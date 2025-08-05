#!/bin/bash

echo "=== Creating Simple Single-Org Channel ==="

# Use Ibn organization only to avoid multi-org policy issues
export CORE_PEER_MSPCONFIGPATH=/opt/gopath/src/github.com/hyperledger/fabric/peer/crypto/peerOrganizations/ibn.ictu.edu.vn/users/Admin@ibn.ictu.edu.vn/msp
export CORE_PEER_ADDRESS=peer0.ibn.ictu.edu.vn:7051
export CORE_PEER_LOCALMSPID=IbnMSP
export CORE_PEER_TLS_ENABLED=false

echo "Creating simple channel with Ibn org only..."

# Create a minimal configtx for single org
cat > /tmp/simple-configtx.yaml << EOF
Organizations:
  - &IbnOrg
      Name: IbnMSP
      ID: IbnMSP
      MSPDir: /opt/gopath/src/github.com/hyperledger/fabric/peer/crypto/peerOrganizations/ibn.ictu.edu.vn/msp
      Policies:
          Readers:
              Type: Signature
              Rule: "OR('IbnMSP.member')"
          Writers:
              Type: Signature
              Rule: "OR('IbnMSP.member')" 
          Admins:
              Type: Signature
              Rule: "OR('IbnMSP.admin')"

Application: &ApplicationDefaults
    Organizations:
    Policies:
        Readers:
            Type: Signature
            Rule: "OR('IbnMSP.member')"
        Writers:
            Type: Signature
            Rule: "OR('IbnMSP.member')"
        Admins:
            Type: Signature
            Rule: "OR('IbnMSP.admin')"

Profiles:
    SimpleChannel:
        Consortium: SampleConsortium
        <<: *ChannelDefaults
        Application:
            <<: *ApplicationDefaults
            Organizations:
                - *IbnOrg
EOF

# Copy to CLI container
docker cp /tmp/simple-configtx.yaml cli:/tmp/

# Generate simple channel tx inside container
docker exec cli configtxgen -profile SimpleChannel -outputCreateChannelTx simple.tx -channelID simple -configPath /tmp

# Create channel
docker exec cli peer channel create -o orderer.ictu.edu.vn:7050 -c simple -f simple.tx --outputBlock simple.block

echo "Channel creation completed!"
