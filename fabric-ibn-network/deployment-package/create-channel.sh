#!/bin/bash

echo "=== Creating Channel mychannel ==="

# Set environment for Ibn organization
export CORE_PEER_TLS_ENABLED=false
export CORE_PEER_LOCALMSPID="IbnMSP"
export CORE_PEER_TLS_ROOTCERT_FILE=/opt/gopath/src/github.com/hyperledger/fabric/peer/crypto/peerOrganizations/ibn.ictu.edu.vn/peers/peer0.ibn.ictu.edu.vn/tls/ca.crt
export CORE_PEER_MSPCONFIGPATH=/opt/gopath/src/github.com/hyperledger/fabric/peer/crypto/peerOrganizations/ibn.ictu.edu.vn/users/Admin@ibn.ictu.edu.vn/msp
export CORE_PEER_ADDRESS=peer0.ibn.ictu.edu.vn:7051

echo "Creating channel..."
docker exec cli peer channel create -o orderer.ictu.edu.vn:7050 -c mychannel -f /opt/gopath/src/github.com/hyperledger/fabric/peer/channel-artifacts/channel.tx

echo "Joining Ibn peer to channel..."
docker exec cli peer channel join -b mychannel.block

echo "Joining Partner1 peer to channel..."
docker exec -e CORE_PEER_MSPCONFIGPATH=/opt/gopath/src/github.com/hyperledger/fabric/peer/crypto/peerOrganizations/partner1.ibn.ictu/users/Admin@partner1.ibn.ictu/msp -e CORE_PEER_ADDRESS=peer0.partner1.ibn.ictu:8051 -e CORE_PEER_LOCALMSPID=Partner1MSP cli peer channel join -b mychannel.block

echo "Joining Partner2 peer to channel..."
docker exec -e CORE_PEER_MSPCONFIGPATH=/opt/gopath/src/github.com/hyperledger/fabric/peer/crypto/peerOrganizations/partner2.ibn.ictu/users/Admin@partner2.ibn.ictu/msp -e CORE_PEER_ADDRESS=peer0.partner2.ibn.ictu:9051 -e CORE_PEER_LOCALMSPID=Partner2MSP cli peer channel join -b mychannel.block

echo "Channel creation completed!"
