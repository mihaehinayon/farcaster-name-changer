const { ethers } = require('ethers');
require('dotenv').config();

async function derivePrivateKey() {
  const mnemonic = process.env.RECOVERY_PHRASE;
  
  if (!mnemonic) {
    console.error('Please set RECOVERY_PHRASE in your .env file');
    process.exit(1);
  }

  try {
    // Create wallet from mnemonic
    const wallet = ethers.Wallet.fromPhrase(mnemonic);
    
    console.log('Derived address:', wallet.address);
    console.log('Private key:', wallet.privateKey);
    
    // Check if this matches your custody address
    const custodyAddress = process.env.CUSTODY_ADDRESS;
    if (custodyAddress) {
      const matches = wallet.address.toLowerCase() === custodyAddress.toLowerCase();
      console.log(`Matches custody address: ${matches}`);
      
      if (matches) {
        console.log('\n✅ Perfect! Use this private key in your .env file:');
        console.log(`PRIVATE_KEY=${wallet.privateKey}`);
      } else {
        console.log('\n❌ This recovery phrase doesn\'t control your custody address');
        console.log('You may need to try a different derivation path or phrase');
      }
    }
    
  } catch (error) {
    console.error('Error deriving key:', error.message);
  }
}

derivePrivateKey();