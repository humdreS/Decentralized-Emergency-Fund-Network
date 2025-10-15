# 🌪️ Decentralized Emergency Fund Network

Welcome to a revolutionary Web3 solution for disaster relief! This project automates the release of emergency funds using smart contracts on the Stacks blockchain, triggered by verified alerts from IoT sensors. It addresses real-world problems like delays in aid distribution, bureaucratic inefficiencies, and lack of transparency in disaster response, ensuring funds reach affected areas quickly and verifiably.

## ✨ Features

🌍 Real-time disaster detection via registered IoT sensors  
💰 Automated fund releases to pre-registered beneficiaries  
🔒 Transparent verification process using decentralized oracles  
📊 Immutable audit trails for all transactions and alerts  
🗳️ Governance for fund management and parameter updates  
🚨 Multi-level alert validation to prevent false positives  
💸 Support for multiple funding sources and token types  
📈 Scalable for global deployment across disaster-prone regions  

## 🛠 How It Works

This project involves 8 smart contracts written in Clarity, working together to create a secure, decentralized system. Here's a high-level overview:

1. **SensorRegistry.clar**: Registers IoT sensors with unique IDs, owners, locations, and validation thresholds. Ensures only trusted devices can submit alerts.
2. **AlertSubmission.clar**: Handles incoming disaster alerts from sensors, including data like severity, location, and timestamp. Stores alerts immutably for verification.
3. **OracleVerification.clar**: Acts as a decentralized oracle aggregator, collecting votes from multiple validators (e.g., trusted nodes) to confirm alert authenticity.
4. **FundPool.clar**: Manages the escrow of emergency funds (in STX or custom tokens), allowing deposits from donors and governments.
5. **BeneficiaryRegistry.clar**: Registers and verifies beneficiaries (e.g., NGOs, local governments) with eligibility criteria and payout addresses.
6. **ReleaseTrigger.clar**: Automatically triggers fund releases when an alert is verified, calculating amounts based on severity and affected areas.
7. **Governance.clar**: Enables token holders to vote on system updates, like adding new sensor types or adjusting release thresholds.
8. **AuditLog.clar**: Logs all actions (registrations, alerts, verifications, releases) for transparency and post-event audits.

**For Fund Contributors (Donors/Governments)**  
- Deposit funds into the FundPool contract using deposit-funds (amount, token-type).  
- Set allocation rules via Governance proposals.  

**For Sensor Operators**  
- Register your IoT device with register-sensor (sensor-id, location, owner-principal).  
- Submit alerts via submit-alert (sensor-id, disaster-type, severity, data-hash) when a disaster is detected (e.g., earthquake via seismic sensors).  

**For Validators/Oracles**  
- Vote on pending alerts using verify-alert (alert-id, vote-true/false) in OracleVerification.  
- A consensus threshold (e.g., 70% approval) confirms the alert.  

**For Beneficiaries**  
- Register with register-beneficiary (principal, region, eligibility-proof).  
- Once an alert is verified and matches your region, funds are auto-released via ReleaseTrigger's execute-release function.  

**Overall Flow**  
1. Sensors detect disasters and submit alerts.  
2. Oracles verify the alert's validity.  
3. Upon confirmation, ReleaseTrigger pulls from FundPool and distributes to matching beneficiaries.  
4. All steps are logged in AuditLog for public scrutiny.  

Boom! Funds are released in minutes, not days, with full blockchain transparency. This setup minimizes human intervention, reduces corruption risks, and scales for various disasters like floods, wildfires, or hurricanes.