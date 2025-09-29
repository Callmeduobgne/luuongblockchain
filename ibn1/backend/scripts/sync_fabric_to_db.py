import argparse
from datetime import datetime
from models.channel import Channel
from fabric_grpc_client import FabricSDKService

def sync_channel(channel_name: str) -> bool:
    channel_model = Channel()
    channel = channel_model.get_channel_by_fabric_id(channel_name)
    if not channel:
        return False
    fabric = FabricSDKService()
    snapshot = fabric.grpc_service.get_full_channel_snapshot(channel_name)
    update = {
        "block_height": snapshot.get("block_height", 0),
        "last_block": snapshot.get("last_block", {}),
        "current_block_hash": snapshot.get("current_block_hash"),
        "previous_block_hash": snapshot.get("previous_block_hash"),
        "organizations": snapshot.get("organizations", channel.get("organizations", [])),
        "peers": snapshot.get("peers", channel.get("peers", [])),
        "orderers": snapshot.get("orderers", channel.get("orderers", [])),
        "creation_block": 0,
        "anchor_peers": snapshot.get("anchor_peers", []),
        "chaincodes": snapshot.get("chaincodes", []),
        "last_sync_at": datetime.utcnow()
    }
    return channel_model.update_channel(channel["id"], update) is not None

def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--channel", required=True)
    args = parser.parse_args()
    ok = sync_channel(args.channel)
    print({"success": ok})

if __name__ == "__main__":
    main()


