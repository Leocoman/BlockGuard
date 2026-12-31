# BlockGuard — AI-Powered Blockchain Fraud Detection

\<p align="center">   \<strong>Intelligent Cryptocurrency Transaction Analysis Using Machine Learning and Blockchain Technology\</strong> \</p>

\<p align="center">   \<img src="[https://img.shields.io/badge/Python-3.11-blue?logo=python](https://img.shields.io/badge/Python-3.11-blue?logo=python)" />   \<img src="[https://img.shields.io/badge/FastAPI-Backend-009688?logo=fastapi](https://img.shields.io/badge/FastAPI-Backend-009688?logo=fastapi)" />   \<img src="[https://img.shields.io/badge/React-Frontend-61DAFB?logo=react](https://img.shields.io/badge/React-Frontend-61DAFB?logo=react)" />   \<img src="[https://img.shields.io/badge/Docker-Containerized-2496ED?logo=docker](https://img.shields.io/badge/Docker-Containerized-2496ED?logo=docker)" />   \<img src="[https://img.shields.io/badge/Ethereum-Sepolia-627EEA?logo=ethereum](https://img.shields.io/badge/Ethereum-Sepolia-627EEA?logo=ethereum)" /> \</p>

## 1. Overview

**BlockGuard** is an AI-powered blockchain fraud detection platform designed to analyze cryptocurrency transactions and identify potentially illicit financial activities.

The system combines Machine Learning, Explainable AI (XAI), and Ethereum blockchain technology to provide transaction classification, risk analysis, model interpretability, transaction history, and blockchain-based fraud record management.

The project uses the Elliptic Bitcoin Transaction Dataset to develop and evaluate machine learning models.

## 2. Key Features

- **AI Fraud Detection:** Classification of cryptocurrency transactions as licit or illicit.
- **Multiple ML Models:** Dummy Classifier, Logistic Regression, Random Forest and HistGradientBoosting.
- **Explainable AI:** SHAP-based explanations for individual transaction predictions.
- **Transaction Analytics:** Statistical dashboards, fraud distribution and transaction history.
- **Model Evaluation:** Confusion matrices, model metrics and feature importance.
- **Blockchain Integration:** Interaction with Ethereum Sepolia.
- **BGU Utility Token:** ERC-20 token supporting the BlockGuard ecosystem.
- **Tokenomics Dashboard:** Token allocation and wallet balance visualization.
- **Blockchain Transfers:** Visualization of BGU transfer activity.
- **REST API:** FastAPI backend providing endpoints for the frontend.
- **Containerization:** Docker and Docker Compose.

## 3. System Architecture

The platform follows a client-server architecture with machine learning, database and blockchain integration.

```text
                    BLOCKGUARD PLATFORM
                            |
             +--------------+--------------+
             |                             |
          FRONTEND                       BACKEND
        React + Vite                     FastAPI
             |                             |
       Dashboard UI            +-----------+-----------+
       Transactions            |           |           |
       Analytics                ML         SHAP       SQLite
       Models                   |           |           |
       Tokenomics               +-----------+-----------+
       BGU Transfers                        |
             |                       Web3 Integration
             |                             |
             +---------------------- Ethereum Sepolia
                                           |
                                      BGU ERC-20
```

### Technology Stack

| Component        | Technologies                   |
| ---------------- | ------------------------------ |
| Frontend         | React, JavaScript, Vite        |
| Backend          | Python 3.11, FastAPI           |
| Machine Learning | Scikit-learn, NumPy, Pandas    |
| Explainable AI   | SHAP                           |
| Blockchain       | Ethereum, Web3.py              |
| Smart Contract   | Solidity, ERC-20, OpenZeppelin |
| Database         | SQLite                         |
| Visualization    | Recharts                       |
| Deployment       | Docker, Docker Compose         |

## 4. Machine Learning Models

BlockGuard implements four machine learning models:

1. Dummy Classifier
2. Logistic Regression
3. Random Forest
4. HistGradientBoosting

The models analyze transaction features from the Elliptic dataset and estimate the probability that a transaction belongs to the licit or illicit class.

The platform provides transaction classification, prediction probabilities, model performance metrics, confusion matrices, feature importance and SHAP-based local explanations.

## 5. Blockchain Integration

BlockGuard integrates with the Ethereum Sepolia test network.

### BGU Utility Token

| Property     | Value                    |
| ------------ | ------------------------ |
| Token name   | BlockGuard Utility Token |
| Symbol       | BGU                      |
| Standard     | ERC-20                   |
| Network      | Ethereum Sepolia         |
| Total supply | 100,000,000 BGU          |
| Decimals     | 18                       |

### Smart Contract

**Contract address:**

`0x4118FDd80D98Fa0C0675B1FAEA817A07Db8C859F`

[View BGU Smart Contract on Etherscan](https://sepolia.etherscan.io/address/0x4118FDd80D98Fa0C0675B1FAEA817A07Db8C859F)

### Token Allocation

| Allocation                | Percentage |
| ------------------------- | ---------: |
| Development and Ecosystem |        30% |
| Treasury                  |        20% |
| Team and Collaborators    |        15% |
| Partnerships and Research |        15% |
| Community and Adoption    |        10% |
| Strategic Reserve         |        10% |
| **Total**                 |   **100%** |

BGU is designed as a utility token for potential access to premium analytical services, advanced reports, API usage and ecosystem incentives.

The token is deployed on a test network and is not presented as an investment product.

## 6. Project Structure

The following structure reflects the current project organization:

```text
blockchain-fraud-detection/
│
├── backend/
│   ├── app/
│   │   ├── blockchain/
│   │   │   ├── bgu_service.py
│   │   │   └── blockchain_service.py
│   │   ├── dataset.py
│   │   ├── explainability.py
│   │   ├── feature_importance.py
│   │   ├── history.py
│   │   ├── main.py
│   │   ├── model.py
│   │   ├── model_metrics.py
│   │   └── schemas.py
│   │
│   ├── blockchain/
│   │   └── FraudRegistry.json
│   ├── data/
│   │   ├── processed/
│   │   └── raw/
│   ├── database/
│   ├── models/
│   ├── clean_classes.py
│   ├── distribute_bgu.py
│   ├── inspect_data.py
│   ├── test_api.py
│   ├── test_blockchain.py
│   ├── test_dataset.py
│   ├── Dockerfile
│   └── requirements.txt
│
├── frontend/
│   ├── blockchain/
│   ├── components/
│   │   ├── DashbordLayout.jsx
│   │   ├── Header.jsx
│   │   ├── Sidebar.jsx
│   │   └── wdw.jsx
│   ├── page/
│   │   ├── Analytics.jsx
│   │   ├── BGUTransfers.jsx
│   │   ├── Blockchain.jsx
│   │   ├── Dashbord.jsx
│   │   ├── History.jsx
│   │   ├── Models.jsx
│   │   ├── Settings.jsx
│   │   ├── Tokenomics.jsx
│   │   └── Transactions.jsx
│   ├── public/
│   ├── services/
│   │   └── api.js
│   ├── src/
│   ├── Dockerfile
│   ├── package.json
│   └── vite.config.js
│
├── docs/
├── notebooks/
├── results/
├── src/
├── docker-compose.yml
├── requirements.txt
└── README.md
```

**Note:** Model artifacts, datasets, generated results and local environment files may be excluded from Git tracking. Their distribution and setup instructions should be documented separately.

## 7. Installation and Execution

### Requirements

- Git
- Docker Desktop
- Docker Compose

### Clone the repository

```bash
git clone YOUR_GITHUB_REPOSITORY_URL
cd blockchain-fraud-detection
```

### Prepare the environment

Make sure the required trained model artifacts and Elliptic dataset are available in the backend directories:

```text
backend/data/
backend/models/
```

Configure the backend environment variables in:

```text
backend/.env
```

Do not commit private keys, RPC credentials or other sensitive values to GitHub.

### Run with Docker Compose

Build and start the application:

```bash
docker compose up -d --build
```

Check container status:

```bash
docker compose ps
```

View backend logs:

```bash
docker compose logs -f backend
```

View frontend logs:

```bash
docker compose logs -f frontend
```

Stop the application:

```bash
docker compose down
```

The Docker Compose configuration mounts the backend data, model and database directories.

## 8. Application Access

After starting the containers:

| Service             | URL                                                          |
| ------------------- | ------------------------------------------------------------ |
| BlockGuard Frontend | [http://localhost:5173](http://localhost:5173)               |
| Backend API         | [http://localhost:8004](http://localhost:8004)               |
| API Documentation   | [http://localhost:8004/docs](http://localhost:8004/docs)     |
| Health Check        | [http://localhost:8004/health](http://localhost:8004/health) |

## 9. API Functionality

The backend provides REST endpoints for:

- Health checks and model information.
- Transaction fraud predictions.
- Elliptic transaction lookup and analysis.
- Transaction history and statistics.
- Model metrics and feature importance.
- SHAP-based transaction explanations.
- Blockchain fraud registry operations.
- BGU token information, balances and transfers.

Interactive API documentation is available through FastAPI Swagger UI at:

[http://localhost:8004/docs](http://localhost:8004/docs)

## 10. Development and Future Improvements

Potential future improvements include:

- Real-time blockchain transaction monitoring.
- Additional fraud detection algorithms.
- Improved model calibration and evaluation.
- Advanced SHAP visualizations.
- Integration with additional blockchain networks.
- Production deployment and monitoring.
- Further development of BGU utility within the platform.

## 11. Academic Project

BlockGuard was developed as an academic and engineering project combining:

- Artificial Intelligence and Machine Learning.
- Financial fraud detection.
- Explainable Artificial Intelligence.
- Blockchain and smart contracts.
- Full-stack software engineering.
- Containerized application deployment.

## 12. Author

**Project:** BlockGuard — AI-Powered Blockchain Fraud Detection
Leonardo Bernardo Comendala
**Repository:** https://github.com/Leocoman/BlockGuard/

---

*This project is intended for research, educational and demonstration purposes. Machine learning predictions should not be treated as definitive proof of illicit activity.*
