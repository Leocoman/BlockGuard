
// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

/**
 * @title FraudRegistry
 * @dev Stores verifiable references to BlockGuard fraud analyses.
 * Full transaction data and ML features remain off-chain.
 */
contract FraudRegistry {
    address public owner;

    mapping(address => bool) public authorizedAnalyzers;

    struct Analysis {
        bytes32 transactionHash;
        uint8 riskScore;
        bool isIllicit;
        string modelVersion;
        uint256 timestamp;
        bool exists;
    }

    mapping(bytes32 => Analysis) private analyses;

    event AnalyzerAuthorizationChanged(
        address indexed analyzer,
        bool authorized
    );

    event AnalysisRecorded(
        bytes32 indexed transactionHash,
        uint8 riskScore,
        bool isIllicit,
        string modelVersion,
        address indexed analyzer,
        uint256 timestamp
    );

    modifier onlyOwner() {
        require(msg.sender == owner, "Only owner");
        _;
    }

    modifier onlyAuthorizedAnalyzer() {
        require(
            authorizedAnalyzers[msg.sender],
            "Analyzer not authorized"
        );
        _;
    }

    constructor() {
        owner = msg.sender;
        authorizedAnalyzers[msg.sender] = true;

        emit AnalyzerAuthorizationChanged(msg.sender, true);
    }

    function setAnalyzerAuthorization(
        address analyzer,
        bool authorized
    ) external onlyOwner {
        require(analyzer != address(0), "Invalid analyzer address");

        authorizedAnalyzers[analyzer] = authorized;

        emit AnalyzerAuthorizationChanged(analyzer, authorized);
    }

    function recordAnalysis(
        bytes32 transactionHash,
        uint8 riskScore,
        bool isIllicit,
        string calldata modelVersion
    ) external onlyAuthorizedAnalyzer {
        require(transactionHash != bytes32(0), "Invalid transaction hash");
        require(riskScore <= 100, "Risk score must be 0-100");
        require(bytes(modelVersion).length > 0, "Model version required");

        analyses[transactionHash] = Analysis({
            transactionHash: transactionHash,
            riskScore: riskScore,
            isIllicit: isIllicit,
            modelVersion: modelVersion,
            timestamp: block.timestamp,
            exists: true
        });

        emit AnalysisRecorded(
            transactionHash,
            riskScore,
            isIllicit,
            modelVersion,
            msg.sender,
            block.timestamp
        );
    }

    function getAnalysis(
        bytes32 transactionHash
    ) external view returns (
        bytes32,
        uint8,
        bool,
        string memory,
        uint256,
        bool
    ) {
        Analysis memory analysis = analyses[transactionHash];

        return (
            analysis.transactionHash,
            analysis.riskScore,
            analysis.isIllicit,
            analysis.modelVersion,
            analysis.timestamp,
            analysis.exists
        );
    }

    function analysisExists(
        bytes32 transactionHash
    ) external view returns (bool) {
        return analyses[transactionHash].exists;
    }
}