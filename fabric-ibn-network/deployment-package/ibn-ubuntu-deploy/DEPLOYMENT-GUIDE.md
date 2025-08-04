# 🐧 Ubuntu Server Deployment Guide

## 📋 Prerequisites
- Ubuntu 18.04+ server
- SSH access with sudo privileges
- Internet connection

## 🚀 Quick Deploy (One Command)
```bash
./ubuntu-deploy.sh
```

## 📝 What the script does:
1. ✅ Checks Ubuntu environment
2. ✅ Installs Docker & Docker Compose (if needed)
3. ✅ Generates crypto materials
4. ✅ Creates channel artifacts
5. ✅ Starts blockchain network (5 containers)
6. ✅ Creates and joins channel
7. ✅ **Deploys chaincode (Docker-in-Docker works!)**
8. ✅ Initializes ledger with sample data
9. ✅ Tests all chaincode functions

## 🎯 Expected Results:
- **Network Health: 100%**
- **Chaincode deployment: SUCCESS**
- **All tests: PASSED**

## 🧪 Test Commands:
```bash
# Query all assets
docker exec cli peer chaincode query -C mychannel -n ibn-basic -c '{"function":"GetAllAssets","Args":[]}'

# Create new asset
docker exec cli peer chaincode invoke -o orderer.ictu.edu.vn:7050 --tls --cafile /opt/gopath/src/github.com/hyperledger/fabric/peer/crypto/ordererOrganizations/ictu.edu.vn/orderers/orderer.ictu.edu.vn/msp/tlscacerts/tlsca.ictu.edu.vn-cert.pem -C mychannel -n ibn-basic --peerAddresses peer0.ibn.ictu.edu.vn:7051 --tlsRootCertFiles /opt/gopath/src/github.com/hyperledger/fabric/peer/crypto/peerOrganizations/ibn.ictu.edu.vn/peers/peer0.ibn.ictu.edu.vn/tls/ca.crt -c '{"function":"CreateAsset","Args":["asset8","orange","25","ServerUser","1000"]}'

# Check network status
docker-compose ps
```

## 🛑 Stop Network:
```bash
docker-compose down
```

## 🔄 Restart Network:
```bash
./ubuntu-deploy.sh
```

## ✨ Ubuntu Advantages:
- ✅ **Full Docker-in-Docker support**
- ✅ **Native Linux performance**
- ✅ **Direct Docker socket access**
- ✅ **Complete chaincode capabilities**
- ✅ **No virtualization overhead**

**🎉 On Ubuntu, everything works perfectly!**
