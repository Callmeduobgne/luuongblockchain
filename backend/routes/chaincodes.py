from flask import Blueprint, request, jsonify
from werkzeug.utils import secure_filename
import os
import tempfile
from services.auth_service import AuthService
from services.fabric_service import FabricService
from models.chaincode import Chaincode

chaincodes_bp = Blueprint('chaincodes', __name__)
auth_service = AuthService()
fabric_service = FabricService()
chaincode_model = Chaincode()

@chaincodes_bp.route('', methods=['GET'])
@auth_service.require_auth
def get_chaincodes():
    """GET /api/v1/chaincodes"""
    try:
        page = request.args.get('page', 1, type=int)
        limit = request.args.get('limit', 10, type=int)
        search = request.args.get('search', '')
        channel_id = request.args.get('channel_id', '')
        project_id = request.args.get('project_id', '')
        
        result = chaincode_model.get_chaincodes(
            page, limit, search, 
            channel_id if channel_id else None,
            project_id if project_id else None
        )
        return jsonify(result), 200
        
    except Exception as e:
        return jsonify({"message": str(e)}), 500

@chaincodes_bp.route('', methods=['POST'])
@auth_service.require_permission('can_deploy_chaincode')
def deploy_chaincode():
    """POST /api/v1/chaincodes"""
    try:
        data = request.get_json()
        
        # Validate required fields
        required_fields = ['name', 'channel_id', 'project_id']
        for field in required_fields:
            if not data.get(field):
                return jsonify({"message": f"{field} is required"}), 400
        
        # Add creator
        current_user = auth_service.get_current_user()
        data['created_by'] = current_user["id"]
        
        chaincode = chaincode_model.create_chaincode(data)
        
        # Real deployment process
        try:
            # Deploy chaincode to Fabric network
            deployment_result = fabric_service.deploy_chaincode(
                chaincode_name=data['name'],
                chaincode_path=data.get('chaincode_path', ''),
                channel_name=data.get('channel_name', 'ibnchannel'),
                version=data.get('version', '1.0'),
                language=data.get('language', 'javascript'),
                endorsement_policy=data.get('endorsement_policy', ''),
                init_required=data.get('init_required', False),
                collections_config=data.get('collections_config', None)
            )

            if deployment_result['success']:
                # Update deployment status to "Deployed"
                chaincode_model.update_deployment_status(
                    chaincode["id"],
                    "Deployed",
                    current_user["id"],
                    deployment_result.get('transaction_id', ''),
                    deployment_result.get('block_number', 0)
                )
                chaincode["deployment_status"] = "Deployed"
                chaincode["transaction_id"] = deployment_result.get('transaction_id', '')
                chaincode["block_number"] = deployment_result.get('block_number', 0)

                return jsonify(chaincode), 201
            else:
                # Update deployment status to "Failed"
                chaincode_model.update_deployment_status(chaincode["id"], "Failed")
                return jsonify({
                    "message": f"Deployment failed: {deployment_result.get('error', 'Unknown error')}",
                    "chaincode": chaincode
                }), 500

        except Exception as deploy_error:
            # Update deployment status to "Failed"
            chaincode_model.update_deployment_status(chaincode["id"], "Failed")
            return jsonify({
                "message": f"Deployment failed: {str(deploy_error)}",
                "chaincode": chaincode
            }), 500
        
    except Exception as e:
        return jsonify({"message": str(e)}), 400

@chaincodes_bp.route('/<chaincode_id>', methods=['GET'])
@auth_service.require_auth
def get_chaincode(chaincode_id):
    """GET /api/v1/chaincodes/:id"""
    try:
        chaincode = chaincode_model.get_chaincode_by_id(chaincode_id)
        if not chaincode:
            return jsonify({"message": "Chaincode not found"}), 404
        
        return jsonify(chaincode), 200
        
    except Exception as e:
        return jsonify({"message": str(e)}), 500

@chaincodes_bp.route('/<chaincode_id>', methods=['PUT'])
@auth_service.require_permission('can_deploy_chaincode')
def update_chaincode(chaincode_id):
    """PUT /api/v1/chaincodes/:id"""
    try:
        data = request.get_json()
        
        # Remove fields that shouldn't be updated directly
        protected_fields = ['_id', 'id', 'created_at', 'deployed_at', 'deployment_status', 'invocations']
        for field in protected_fields:
            data.pop(field, None)
        
        chaincode = chaincode_model.update_chaincode(chaincode_id, data)
        if not chaincode:
            return jsonify({"message": "Chaincode not found or no changes made"}), 404
        
        return jsonify(chaincode), 200
        
    except Exception as e:
        return jsonify({"message": str(e)}), 400

@chaincodes_bp.route('/<chaincode_id>', methods=['DELETE'])
@auth_service.require_permission('can_deploy_chaincode')
def delete_chaincode(chaincode_id):
    """DELETE /api/v1/chaincodes/:id"""
    try:
        success = chaincode_model.delete_chaincode(chaincode_id)
        if not success:
            return jsonify({"message": "Chaincode not found"}), 404
        
        return jsonify({
            "success": True,
            "message": "Chaincode deleted successfully"
        }), 200
        
    except Exception as e:
        return jsonify({"message": str(e)}), 400

@chaincodes_bp.route('/<chaincode_id>/invoke', methods=['POST'])
@auth_service.require_auth
def invoke_chaincode(chaincode_id):
    """POST /api/v1/chaincodes/:id/invoke"""
    try:
        data = request.get_json()
        
        # Validate required fields
        if not data.get('function_name'):
            return jsonify({"message": "function_name is required"}), 400
        
        chaincode = chaincode_model.get_chaincode_by_id(chaincode_id)
        if not chaincode:
            return jsonify({"message": "Chaincode not found"}), 404
        
        if chaincode["deployment_status"] != "Deployed":
            return jsonify({"message": "Chaincode is not deployed"}), 400
        
        # Get channel info
        from models.channel import Channel
        channel_model = Channel()
        channel = channel_model.get_channel_by_id(chaincode["channel_id"])
        if not channel:
            return jsonify({"message": "Channel not found"}), 404
        
        current_user = auth_service.get_current_user()
        
        try:
            # Invoke chaincode using Fabric service
            result = fabric_service.invoke_chaincode(
                channel["fabric_channel_id"],
                chaincode["name"],
                data["function_name"],
                data.get("args", []),
                current_user["id"]
            )
            
            # Record invocation
            invocation_data = {
                "function_name": data["function_name"],
                "user_id": current_user["id"],
                "transaction_id": result["transaction_id"],
                "success": True,
                "execution_time": result.get("execution_time", 0)
            }
            chaincode_model.add_invocation(chaincode_id, invocation_data)
            
            return jsonify({
                "success": True,
                "transaction_id": result["transaction_id"],
                "result": result["result"]
            }), 200
            
        except Exception as invoke_error:
            # Record failed invocation
            invocation_data = {
                "function_name": data["function_name"],
                "user_id": current_user["id"],
                "transaction_id": "",
                "success": False,
                "execution_time": 0
            }
            chaincode_model.add_invocation(chaincode_id, invocation_data)
            
            return jsonify({
                "success": False,
                "message": str(invoke_error)
            }), 500
        
    except Exception as e:
        return jsonify({"message": str(e)}), 500

@chaincodes_bp.route('/<chaincode_id>/query', methods=['POST'])
@auth_service.require_auth
def query_chaincode(chaincode_id):
    """POST /api/v1/chaincodes/:id/query"""
    try:
        data = request.get_json()
        
        # Validate required fields
        if not data.get('function_name'):
            return jsonify({"message": "function_name is required"}), 400
        
        chaincode = chaincode_model.get_chaincode_by_id(chaincode_id)
        if not chaincode:
            return jsonify({"message": "Chaincode not found"}), 404
        
        if chaincode["deployment_status"] != "Deployed":
            return jsonify({"message": "Chaincode is not deployed"}), 400
        
        # Get channel info
        from models.channel import Channel
        channel_model = Channel()
        channel = channel_model.get_channel_by_id(chaincode["channel_id"])
        if not channel:
            return jsonify({"message": "Channel not found"}), 404
        
        try:
            # Query chaincode using Fabric service
            result = fabric_service.query_chaincode(
                channel["fabric_channel_id"],
                chaincode["name"],
                data["function_name"],
                data.get("args", [])
            )
            
            return jsonify({
                "success": True,
                "result": result
            }), 200
            
        except Exception as query_error:
            return jsonify({
                "success": False,
                "message": str(query_error)
            }), 500
        
    except Exception as e:
        return jsonify({"message": str(e)}), 500

@chaincodes_bp.route('/<chaincode_id>/history', methods=['GET'])
@auth_service.require_auth
def get_chaincode_history(chaincode_id):
    """GET /api/v1/chaincodes/:id/history"""
    try:
        page = request.args.get('page', 1, type=int)
        limit = request.args.get('limit', 10, type=int)
        
        result = chaincode_model.get_invocation_history(chaincode_id, page, limit)
        if result is None:
            return jsonify({"message": "Chaincode not found"}), 404
        
        return jsonify(result), 200
        
    except Exception as e:
        return jsonify({"message": str(e)}), 500

@chaincodes_bp.route('/<chaincode_id>/deploy', methods=['POST'])
@auth_service.require_permission('can_deploy_chaincode')
def redeploy_chaincode(chaincode_id):
    """POST /api/v1/chaincodes/:id/deploy - Redeploy existing chaincode"""
    try:
        data = request.get_json()
        current_user = auth_service.get_current_user()

        # Get existing chaincode
        chaincode = chaincode_model.get_chaincode_by_id(chaincode_id)
        if not chaincode:
            return jsonify({"message": "Chaincode not found"}), 404

        # Update deployment status to "Deploying"
        chaincode_model.update_deployment_status(chaincode_id, "Deploying", current_user["id"])

        # Deploy chaincode to Fabric network
        deployment_result = fabric_service.deploy_chaincode(
            chaincode_name=chaincode['name'],
            chaincode_path=data.get('chaincode_path', chaincode.get('chaincode_path', '')),
            channel_name=data.get('channel_name', chaincode.get('channel_name', 'ibnchannel')),
            version=data.get('version', chaincode.get('version', '1.0')),
            language=data.get('language', chaincode.get('language', 'javascript')),
            endorsement_policy=data.get('endorsement_policy', chaincode.get('endorsement_policy', '')),
            init_required=data.get('init_required', chaincode.get('init_required', False)),
            collections_config=data.get('collections_config', chaincode.get('collections_config', None))
        )

        if deployment_result['success']:
            # Update deployment status to "Deployed"
            updated_chaincode = chaincode_model.update_deployment_status(
                chaincode_id,
                "Deployed",
                current_user["id"],
                deployment_result.get('transaction_id', ''),
                deployment_result.get('block_number', 0)
            )

            return jsonify({
                "message": "Chaincode deployed successfully",
                "chaincode": updated_chaincode,
                "deployment_result": deployment_result
            }), 200
        else:
            # Update deployment status to "Failed"
            chaincode_model.update_deployment_status(chaincode_id, "Failed")
            return jsonify({
                "message": f"Deployment failed: {deployment_result.get('error', 'Unknown error')}",
                "deployment_result": deployment_result
            }), 500

    except Exception as e:
        return jsonify({"message": str(e)}), 500

@chaincodes_bp.route('/deploy', methods=['POST'])
@auth_service.require_permission('can_deploy_chaincode')
def deploy_chaincode_file():
    """POST /api/v1/chaincodes/deploy - Deploy chaincode from uploaded file"""
    try:
        # Check if file is present
        if 'chaincode_package' not in request.files:
            return jsonify({"message": "No chaincode package uploaded"}), 400

        file = request.files['chaincode_package']
        if file.filename == '':
            return jsonify({"message": "No file selected"}), 400

        # Validate file type
        if not file.filename.endswith(('.tar.gz', '.tgz')):
            return jsonify({"message": "Invalid file type. Please upload .tar.gz or .tgz file"}), 400

        # Get form data
        chaincode_name = request.form.get('name')
        chaincode_version = request.form.get('version', '1.0')
        channel_name = request.form.get('channel', 'ibnchannel')
        language = request.form.get('language', 'golang')
        description = request.form.get('description', '')
        init_required = request.form.get('init_required', 'false').lower() == 'true'

        # Validate required fields
        if not chaincode_name:
            return jsonify({"message": "Chaincode name is required"}), 400

        # Save uploaded file temporarily
        filename = secure_filename(file.filename)
        temp_dir = tempfile.mkdtemp()
        file_path = os.path.join(temp_dir, filename)
        file.save(file_path)

        try:
            # Get current user
            current_user = auth_service.get_current_user()

            # Deploy chaincode using Fabric service
            deployment_result = fabric_service.deploy_chaincode(
                chaincode_name=chaincode_name,
                chaincode_path=file_path,  # Path to uploaded file
                channel_name=channel_name,
                version=chaincode_version,
                language=language,
                init_required=init_required
            )

            if deployment_result['success']:
                return jsonify({
                    "success": True,
                    "message": deployment_result['message'],
                    "chaincode": {
                        "name": chaincode_name,
                        "version": chaincode_version,
                        "channel": channel_name,
                        "language": language,
                        "status": "Deployed",
                        "deployment_method": deployment_result.get('deployment_method', 'docker_cli'),
                        "steps_completed": deployment_result.get('steps_completed', []),
                        "deployment_time": deployment_result.get('deployment_time')
                    }
                }), 201
            else:
                return jsonify({
                    "success": False,
                    "message": deployment_result.get('message', 'Deployment failed'),
                    "error": deployment_result.get('error', 'Unknown error')
                }), 500

        finally:
            # Clean up temporary file
            try:
                os.remove(file_path)
                os.rmdir(temp_dir)
            except Exception:
                pass  # Ignore cleanup errors

    except Exception as e:
        return jsonify({
            "success": False,
            "message": f"Deployment failed: {str(e)}",
            "error": str(e)
        }), 500
