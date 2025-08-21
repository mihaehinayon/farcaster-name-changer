const { makeUserNameProofClaim, EthersEip712Signer } = require('@farcaster/hub-nodejs');
const { ethers } = require('ethers');
require('dotenv').config();

class FarcasterNameChanger {
  constructor(privateKey, fid, custodyAddress) {
    this.privateKey = privateKey;
    this.fid = fid;
    this.custodyAddress = custodyAddress;
    this.wallet = new ethers.Wallet(privateKey);
    this.accountKey = new EthersEip712Signer(this.wallet);
  }

  async changeName(newName) {
    try {
      console.log(`Attempting to change Farcaster name to: ${newName}`);
      
      // Verify the private key controls the custody address
      const derivedAddress = this.wallet.address.toLowerCase();
      const providedAddress = this.custodyAddress.toLowerCase();
      
      console.log(`Derived address from private key: ${derivedAddress}`);
      console.log(`Provided custody address: ${providedAddress}`);
      console.log(`Addresses match: ${derivedAddress === providedAddress}`);
      
      if (derivedAddress !== providedAddress) {
        throw new Error('Private key does not control the provided custody address');
      }
      
      // Generate timestamp
      const timestamp = Math.floor(Date.now() / 1000);
      
      // Create claim using the official Hub SDK method
      const claim = makeUserNameProofClaim({
        name: newName,
        timestamp: BigInt(timestamp),
        owner: this.custodyAddress,
      });

      console.log('Generated claim:', claim);

      // Sign using the official Hub SDK method (following documentation exactly)
      const signatureBytes = (await this.accountKey.signUserNameProofClaim(claim))._unsafeUnwrap();
      const signature = '0x' + Buffer.from(signatureBytes).toString('hex');
      console.log('Generated signature:', signature);

      // Prepare the request payload following documentation format
      // For changing existing name: from=fid, to=fid, fid=fid (transferring to yourself with new name)
      const payload = {
        name: newName,
        from: this.fid,
        to: this.fid,
        fid: this.fid,
        owner: this.custodyAddress,
        timestamp: timestamp,
        signature: signature
      };

      console.log('Request payload:', payload);

      // Make the API call
      const response = await fetch('https://fnames.farcaster.xyz/transfers', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(payload)
      });

      const result = await response.json();
      
      if (response.ok) {
        console.log('✅ Successfully changed Farcaster name!');
        console.log('Response:', result);
        return { success: true, data: result };
      } else {
        console.error('❌ Failed to change name:', result);
        return { success: false, error: result };
      }

    } catch (error) {
      console.error('❌ Error changing name:', error);
      return { success: false, error: error.message };
    }
  }
}

// Usage example
async function main() {
  // You need to provide these values:
  const PRIVATE_KEY = process.env.PRIVATE_KEY; // Your wallet private key
  const FID = process.env.FID; // Your Farcaster ID
  const CUSTODY_ADDRESS = process.env.CUSTODY_ADDRESS; // Your custody address
  const NEW_NAME = process.env.NEW_NAME; // Desired new name

  if (!PRIVATE_KEY || !FID || !CUSTODY_ADDRESS || !NEW_NAME) {
    console.error('Missing required environment variables:');
    console.error('- PRIVATE_KEY: Your wallet private key');
    console.error('- FID: Your Farcaster ID');
    console.error('- CUSTODY_ADDRESS: Your custody address');
    console.error('- NEW_NAME: Desired new Farcaster name');
    console.error('\nUsage: PRIVATE_KEY=0x... FID=12345 CUSTODY_ADDRESS=0x... NEW_NAME=newname node change-farcaster-name.js');
    process.exit(1);
  }

  const changer = new FarcasterNameChanger(PRIVATE_KEY, parseInt(FID), CUSTODY_ADDRESS);
  const result = await changer.changeName(NEW_NAME);
  
  if (result.success) {
    console.log('\n🎉 Name change completed successfully!');
  } else {
    console.log('\n💥 Name change failed. Check the error above.');
    process.exit(1);
  }
}

// Run if called directly
if (require.main === module) {
  main().catch(console.error);
}

module.exports = FarcasterNameChanger;