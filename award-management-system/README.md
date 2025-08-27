# Award Management System

## 项目概述

Award Management System 是一个专为人力资源外包公司设计的薪酬管理系统，用于解析和管理Fair Work Commission的Awards文件。

## 系统架构

- **后端**: Node.js + TypeScript + Express.js + PostgreSQL
- **前端**: React + TypeScript + Ant Design
- **PDF解析**: pdf-parse + 自定义规则引擎

## 项目结构

```
award-management-system/
├── backend/                # 后端API服务
│   ├── src/
│   │   ├── controllers/    # API控制器
│   │   ├── models/        # 数据模型
│   │   ├── services/      # 业务逻辑
│   │   ├── parsers/       # PDF解析模块
│   │   ├── validators/    # 数据验证
│   │   └── utils/         # 工具函数
│   ├── migrations/        # 数据库迁移
│   └── tests/            # 测试文件
├── frontend/              # 前端Web应用
│   ├── src/
│   │   ├── components/    # React组件
│   │   ├── pages/        # 页面组件
│   │   ├── services/     # API调用
│   │   ├── types/        # TypeScript类型
│   │   └── utils/        # 工具函数
│   └── public/           # 静态资源
└── docs/                 # 项目文档
```

## 快速开始

### 后端启动
```bash
cd backend
npm install
npm run dev
```

### 前端启动
```bash
cd frontend
npm install
npm start
```

## 功能特性

- PDF文档自动解析
- Awards和Pay Guide数据管理
- 数据验证和手工调整
- 多行业支持（30+行业）
- 版本控制和审计日志

## 技术特点

- 遵循Linux之父的设计哲学
- TypeScript全栈类型安全
- 模块化设计，易于维护
- 高性能数据处理
- 企业级用户体验