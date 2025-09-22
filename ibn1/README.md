# IBN Blockchain Network

A comprehensive blockchain network management platform built with Next.js (frontend) and Flask (backend).

## Quick Start

### Prerequisites
- Node.js 16+ and npm/yarn
- Python 3.8+
- MongoDB (optional, will use in-memory storage if not available)

### Backend Setup

1. Navigate to the backend directory:# Islamic Banking Network (IBN) - Blockchain Platform

## 🏦 Giới thiệu

Dự án Blockchain cho Hệ thống Ngân hàng Hồi giáo sử dụng Hyperledger Fabric.

## 🚀 Khởi động nhanh

### Sử dụng Master Script (Khuyến nghị)

```bash
# Khởi động toàn bộ network
./ibn.sh up

# Kiểm tra trạng thái
./ibn.sh status

# Deploy chaincode
./ibn.sh deploy

# Tắt network
./ibn.sh down
```

### Xem tất cả lệnh có sẵn

```bash
./ibn.sh help
```

## 📋 Yêu cầu hệ thống

- Docker & Docker Compose
- Git
- Bash/Zsh shell
- 4GB+ RAM
- 20GB+ dung lượng trống

## 🗂️ Cấu trúc dự án

```
ibn-blockchain/
├── ibn.sh                    # Master control script
├── fabric-ibn-network/       # IBN network chính
│   ├── deployment-package/   # Scripts triển khai
│   ├── chaincode/           # Smart contracts
│   └── bin/                 # Fabric binaries
└── fabric-samples/          # Thư viện tham khảo Hyperledger
```

## �️ Các lệnh chính

| Lệnh | Mô tả |
|------|-------|
| `./ibn.sh up` | Khởi động network |
| `./ibn.sh down` | Tắt network |
| `./ibn.sh status` | Kiểm tra trạng thái |
| `./ibn.sh deploy` | Deploy chaincode |
| `./ibn.sh clean` | Dọn dẹp containers |
| `./ibn.sh logs` | Xem logs |

## � Tài liệu

- [Hướng dẫn khởi động nhanh](QUICK-START.md)
- [Báo cáo tối ưu hóa](FINAL-CLEANUP-SUMMARY.md)
- [Cấu trúc chaincode](fabric-ibn-network/chaincode/README.md)

## 🔧 Troubleshooting

### Network không khởi động được

```bash
# Kiểm tra Docker
docker --version
docker-compose --version

# Dọn dẹp và thử lại
./ibn.sh clean
./ibn.sh up
```

### Port conflicts

```bash
# Kiểm tra ports đang sử dụng
./ibn.sh status
```

## 🤝 Đóng góp

1. Fork repository
2. Tạo feature branch
3. Commit changes
4. Push và tạo Pull Request

## � License

MIT License - Xem file [LICENSE](LICENSE) để biết thêm chi tiết.

## � Liên hệ

- Repository: [https://github.com/Callmeduobgne/ibn.git](https://github.com/Callmeduobgne/ibn1.git)
- Issues: [GitHub Issues](https://github.com/Callmeduobgne/ibn/issues)

---

**Phiên bản hiện tại**: v2.0 (Đã tối ưu hóa)  
**Cập nhật lần cuối**: 29/07/2025
