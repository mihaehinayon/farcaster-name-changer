const { 
  makeUserNameProofClaim, 
  EthersEip712Signer,
  makeUserDataAdd,
  UserDataType,
  FarcasterNetwork,
  NobleEd25519Signer,
  getSSLHubRpcClient,
  getInsecureHubRpcClient,
  Metadata
} = require('@farcaster/hub-nodejs');
const { ethers } = require('ethers');
require('dotenv').config();

class CompleteFarcasterNameChanger {
  constructor(privateKey, fid, custodyAddress) {
    this.privateKey = privateKey;
    this.fid = fid;
    this.custodyAddress = custodyAddress;
    this.wallet = new ethers.Wallet(privateKey);
    this.accountKey = new EthersEip712Signer(this.wallet);
  }

  async releaseCurrentName(currentName) {
    console.log(`Step 1: Releasing current name: ${currentName}`);
    
    const timestamp = Math.floor(Date.now() / 1000);
    
    const claim = makeUserNameProofClaim({
      name: currentName,
      timestamp: BigInt(timestamp),
      owner: this.custodyAddress,
    });

    const signatureResult = await this.accountKey.signUserNameProofClaim(claim);
    
    if (signatureResult.isErr()) {
      throw new Error(`Signature error: ${signatureResult.error}`);
    }
    
    const signature = '0x' + Buffer.from(signatureResult.value).toString('hex');

    // Release name: from=fid, to=0, fid=fid (you're releasing your name)
    const payload = {
      name: currentName,
      from: this.fid,
      to: 0,
      fid: this.fid,
      owner: this.custodyAddress,
      timestamp: timestamp,
      signature: signature
    };

    console.log('Release payload:', payload);

    const response = await fetch('https://fnames.farcaster.xyz/transfers', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(payload)
    });

    const result = await response.json();
    
    if (response.ok) {
      console.log('✅ Successfully released current name!');
      return { success: true, data: result };
    } else {
      console.error('❌ Failed to release name:', result);
      return { success: false, error: result };
    }
  }

  async registerNewName(newName) {
    console.log(`Step 2: Registering new name: ${newName}`);
    
    const timestamp = Math.floor(Date.now() / 1000);
    
    const claim = makeUserNameProofClaim({
      name: newName,
      timestamp: BigInt(timestamp),
      owner: this.custodyAddress,
    });

    const signatureResult = await this.accountKey.signUserNameProofClaim(claim);
    
    if (signatureResult.isErr()) {
      throw new Error(`Signature error: ${signatureResult.error}`);
    }
    
    const signature = '0x' + Buffer.from(signatureResult.value).toString('hex');

    // Register new name: from=0, to=fid, fid=fid (you're claiming the new name)
    const payload = {
      name: newName,
      from: 0,
      to: this.fid,
      fid: this.fid,
      owner: this.custodyAddress,
      timestamp: timestamp,
      signature: signature
    };

    console.log('Register payload:', payload);

    const response = await fetch('https://fnames.farcaster.xyz/transfers', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(payload)
    });

    const result = await response.json();
    
    if (response.ok) {
      console.log('✅ Successfully registered new name!');
      return { success: true, data: result };
    } else {
      console.error('❌ Failed to register name:', result);
      return { success: false, error: result };
    }
  }

  async submitMessage(resultPromise) {
    const result = await resultPromise;
    if (result.isErr()) {
      throw new Error(`Error creating message: ${result.error}`);
    }
    
    // Try multiple hub endpoints
    const hubUrls = [
      'hoyt.farcaster.xyz:2283',
      'nemes.farcaster.xyz:2283', 
      'lamia.farcaster.xyz:2283'
    ];

    for (const hubUrl of hubUrls) {
      try {
        console.log(`Trying hub: ${hubUrl}`);
        const client = getSSLHubRpcClient(hubUrl);
        const metadata = new Metadata();

        const messageSubmitResult = await client.submitMessage(result.value, metadata);
        
        if (messageSubmitResult.isOk()) {
          console.log(`✅ Successfully submitted to hub: ${hubUrl}`);
          return { success: true, data: messageSubmitResult.value };
        } else {
          console.log(`❌ Failed on ${hubUrl}: ${messageSubmitResult.error}`);
        }
      } catch (error) {
        console.log(`❌ Connection error on ${hubUrl}: ${error.message}`);
        continue;
      }
    }
    
    throw new Error('Failed to submit to any hub');
  }

  async publishUsernameToHub(newName, signerPrivateKey) {
    console.log(`Step 3: Publishing username to Farcaster hub: ${newName}`);
    
    try {
      // Create Ed25519 signer for hub messages (different from EIP-712 signer)
      const signerKeyBytes = Buffer.from(signerPrivateKey.replace('0x', ''), 'hex');
      const signer = new NobleEd25519Signer(signerKeyBytes);

      // Data options for message creation
      const dataOptions = {
        fid: this.fid,
        network: FarcasterNetwork.MAINNET,
      };

      // Submit UserData message using the helper function
      const result = await this.submitMessage(
        makeUserDataAdd(
          { type: UserDataType.USERNAME, value: newName },
          dataOptions,
          signer
        )
      );

      console.log('✅ Successfully published username to hub!');
      return result;

    } catch (error) {
      console.error('❌ Failed to publish to hub:', error);
      return { success: false, error: error.message };
    }
  }

  async changeNameComplete(currentName, newName, signerPrivateKey) {
    try {
      // Step 1: Release current name
      console.log('\n=== STEP 1: RELEASE CURRENT NAME ===');
      const releaseResult = await this.releaseCurrentName(currentName);
      if (!releaseResult.success) {
        return { success: false, step: 1, error: releaseResult.error };
      }

      // Wait between operations
      console.log('\nWaiting 3 seconds before next step...');
      await new Promise(resolve => setTimeout(resolve, 3000));

      // Step 2: Register new name
      console.log('\n=== STEP 2: REGISTER NEW NAME ===');
      const registerResult = await this.registerNewName(newName);
      if (!registerResult.success) {
        return { success: false, step: 2, error: registerResult.error };
      }

      // Wait before hub operation
      console.log('\nWaiting 3 seconds before publishing to hub...');
      await new Promise(resolve => setTimeout(resolve, 3000));

      // Step 3: Publish to hub
      console.log('\n=== STEP 3: PUBLISH TO HUB ===');
      const hubResult = await this.publishUsernameToHub(newName, signerPrivateKey);
      if (!hubResult.success) {
        return { success: false, step: 3, error: hubResult.error };
      }

      return { success: true, message: 'Complete fname change successful!' };

    } catch (error) {
      return { success: false, error: error.message };
    }
  }
}

async function main() {
  const PRIVATE_KEY = process.env.PRIVATE_KEY;
  const FID = process.env.FID;
  const CUSTODY_ADDRESS = process.env.CUSTODY_ADDRESS;
  const CURRENT_NAME = process.env.CURRENT_NAME;
  const NEW_NAME = process.env.NEW_NAME;
  const SIGNER_PRIVATE_KEY = process.env.SIGNER_PRIVATE_KEY || PRIVATE_KEY; // For now, use same key

  if (!PRIVATE_KEY || !FID || !CUSTODY_ADDRESS || !NEW_NAME || !CURRENT_NAME) {
    console.error('Missing required environment variables:');
    console.error('- PRIVATE_KEY, FID, CUSTODY_ADDRESS, CURRENT_NAME, NEW_NAME');
    process.exit(1);
  }

  console.log('🚀 Starting complete Farcaster fname change...');
  console.log(`Current name: ${CURRENT_NAME}`);
  console.log(`New name: ${NEW_NAME}`);
  console.log(`FID: ${FID}`);
  console.log(`Custody address: ${CUSTODY_ADDRESS}`);

  const changer = new CompleteFarcasterNameChanger(PRIVATE_KEY, parseInt(FID), CUSTODY_ADDRESS);
  const result = await changer.changeNameComplete(CURRENT_NAME, NEW_NAME, SIGNER_PRIVATE_KEY);
  
  if (result.success) {
    console.log('\n🎉 COMPLETE SUCCESS! Your Farcaster name has been changed!');
    console.log('✅ Name released from registry');
    console.log('✅ New name registered in registry');
    console.log('✅ Username published to Farcaster hub');
    console.log('\nYour new username should appear in Farcaster clients shortly.');
  } else {
    console.log(`\n💥 Failed at step ${result.step || 'unknown'}`);
    console.log('Error:', result.error);
    
    if (result.step === 1) {
      console.log('❌ Could not release current name');
    } else if (result.step === 2) {
      console.log('⚠️  Current name was released but new name registration failed');
      console.log('🔄 You can try registering the new name again');
    } else if (result.step === 3) {
      console.log('⚠️  Name was registered but not published to hub');
      console.log('🔄 You may need to manually publish the username');
    }
  }
}

if (require.main === module) {
  main().catch(console.error);
}

module.exports = CompleteFarcasterNameChanger;