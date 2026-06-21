#![cfg(test)]
use super::*;
use soroban_sdk::{
    testutils::{Address as _, AuthorizedFunction, AuthorizedInvocation},
    token, Address, Env, IntoVal, Symbol,
};

fn create_token(env: &Env, admin: &Address) -> (Address, token::StellarAssetClient) {
    let contract_address = env.register_stellar_asset_contract(admin.clone());
    let client = token::StellarAssetClient::new(env, &contract_address);
    (contract_address, client)
}

#[test]
fn test_full_escrow_flow() {
    let env = Env::default();
    env.mock_all_auths();

    let client_addr = Address::generate(&env);
    let freelancer_addr = Address::generate(&env);
    let approver_addr = Address::generate(&env);

    let (token_addr, token_admin) = create_token(&env, &client_addr);
    // Mint tokens to client
    token_admin.mint(&client_addr, &1000);

    let contract_id = env.register_contract(None, EscrowContract);
    let escrow = EscrowContractClient::new(&env, &contract_id);

    let milestone_id = Symbol::new(&env, "milestone_001");

    // Initialize
    escrow.initialize(
        &client_addr,
        &freelancer_addr,
        &approver_addr,
        &token_addr,
        &500,
        &milestone_id,
    );
    assert_eq!(escrow.get_status(), EscrowStatus::Pending);

    // Fund
    escrow.fund();
    assert_eq!(escrow.get_status(), EscrowStatus::Funded);

    // Release
    escrow.release();
    assert_eq!(escrow.get_status(), EscrowStatus::Released);

    // Freelancer should now have the funds
    let token_client = token::Client::new(&env, &token_addr);
    assert_eq!(token_client.balance(&freelancer_addr), 500);
}

#[test]
fn test_refund_flow() {
    let env = Env::default();
    env.mock_all_auths();

    let client_addr = Address::generate(&env);
    let freelancer_addr = Address::generate(&env);
    let approver_addr = Address::generate(&env);

    let (token_addr, token_admin) = create_token(&env, &client_addr);
    token_admin.mint(&client_addr, &1000);

    let contract_id = env.register_contract(None, EscrowContract);
    let escrow = EscrowContractClient::new(&env, &contract_id);

    escrow.initialize(
        &client_addr,
        &freelancer_addr,
        &approver_addr,
        &token_addr,
        &500,
        &Symbol::new(&env, "milestone_001"),
    );
    escrow.fund();
    escrow.refund();

    assert_eq!(escrow.get_status(), EscrowStatus::Refunded);

    let token_client = token::Client::new(&env, &token_addr);
    assert_eq!(token_client.balance(&client_addr), 1000); // full refund
}
