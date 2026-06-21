/*
 * Stellar Milestones – Soroban Escrow Contract
 *
 * Manages milestone-based escrow:
 *  - Client deposits funds for a milestone
 *  - Platform/DAO approves release to freelancer
 *  - Client can refund if milestone not yet approved
 */

#![no_std]
use soroban_sdk::{
    contract, contractimpl, contracttype, token, Address, Env, Symbol,
};

// ── Storage Keys ──────────────────────────────────────────────────────────────

#[contracttype]
pub enum DataKey {
    Client,
    Freelancer,
    Approver,
    Token,
    Amount,
    MilestoneId,
    Status,
}

#[contracttype]
#[derive(Clone, PartialEq)]
pub enum EscrowStatus {
    Pending,
    Funded,
    Released,
    Refunded,
    Disputed,
}

// ── Contract ──────────────────────────────────────────────────────────────────

#[contract]
pub struct EscrowContract;

#[contractimpl]
impl EscrowContract {
    /// Initialize the escrow with parties and milestone details.
    pub fn initialize(
        env: Env,
        client: Address,
        freelancer: Address,
        approver: Address,
        token: Address,
        amount: i128,
        milestone_id: Symbol,
    ) {
        // Ensure can only be initialized once
        if env.storage().instance().has(&DataKey::Status) {
            panic!("already initialized");
        }

        client.require_auth();

        env.storage().instance().set(&DataKey::Client, &client);
        env.storage().instance().set(&DataKey::Freelancer, &freelancer);
        env.storage().instance().set(&DataKey::Approver, &approver);
        env.storage().instance().set(&DataKey::Token, &token);
        env.storage().instance().set(&DataKey::Amount, &amount);
        env.storage().instance().set(&DataKey::MilestoneId, &milestone_id);
        env.storage().instance().set(&DataKey::Status, &EscrowStatus::Pending);
    }

    /// Client deposits the agreed amount into the escrow contract.
    pub fn fund(env: Env) {
        let client: Address = env.storage().instance().get(&DataKey::Client).unwrap();
        client.require_auth();

        let status: EscrowStatus = env.storage().instance().get(&DataKey::Status).unwrap();
        if status != EscrowStatus::Pending {
            panic!("escrow already funded or settled");
        }

        let token: Address = env.storage().instance().get(&DataKey::Token).unwrap();
        let amount: i128 = env.storage().instance().get(&DataKey::Amount).unwrap();

        let token_client = token::Client::new(&env, &token);
        token_client.transfer(&client, &env.current_contract_address(), &amount);

        env.storage().instance().set(&DataKey::Status, &EscrowStatus::Funded);
    }

    /// Approver releases funds to the freelancer after milestone verification.
    pub fn release(env: Env) {
        let approver: Address = env.storage().instance().get(&DataKey::Approver).unwrap();
        approver.require_auth();

        let status: EscrowStatus = env.storage().instance().get(&DataKey::Status).unwrap();
        if status != EscrowStatus::Funded {
            panic!("escrow must be funded before release");
        }

        let token: Address = env.storage().instance().get(&DataKey::Token).unwrap();
        let amount: i128 = env.storage().instance().get(&DataKey::Amount).unwrap();
        let freelancer: Address = env.storage().instance().get(&DataKey::Freelancer).unwrap();

        let token_client = token::Client::new(&env, &token);
        token_client.transfer(&env.current_contract_address(), &freelancer, &amount);

        env.storage().instance().set(&DataKey::Status, &EscrowStatus::Released);
    }

    /// Client reclaims escrowed funds if the milestone was not completed.
    pub fn refund(env: Env) {
        let client: Address = env.storage().instance().get(&DataKey::Client).unwrap();
        client.require_auth();

        let status: EscrowStatus = env.storage().instance().get(&DataKey::Status).unwrap();
        if status != EscrowStatus::Funded {
            panic!("can only refund a funded escrow");
        }

        let token: Address = env.storage().instance().get(&DataKey::Token).unwrap();
        let amount: i128 = env.storage().instance().get(&DataKey::Amount).unwrap();

        let token_client = token::Client::new(&env, &token);
        token_client.transfer(&env.current_contract_address(), &client, &amount);

        env.storage().instance().set(&DataKey::Status, &EscrowStatus::Refunded);
    }

    /// Query the current escrow status.
    pub fn get_status(env: Env) -> EscrowStatus {
        env.storage().instance().get(&DataKey::Status).unwrap()
    }

    /// Query the escrowed amount.
    pub fn get_amount(env: Env) -> i128 {
        env.storage().instance().get(&DataKey::Amount).unwrap()
    }
}
