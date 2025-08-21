const { 
  makeUserDataAdd,
  UserDataType,
  FarcasterNetwork,
  NobleEd25519Signer,
  getInsecureHubRpcClient,
  Metadata
} = require('@farcaster/hub-nodejs');
require('dotenv').config();

async function debugUsernameChange() {
  const PRIVATE_KEY = process.env.PRIVATE_KEY;
  const FID = parseInt(process.env.FID);
  const NEW_NAME = process.env.NEW_NAME;

  console.log(`🔍 Debug username change for "${NEW_NAME}"...`);
  console.log(`FID: ${FID}`);
  console.log(`Timestamp: ${Math.floor(Date.now() / 1000)}`);
  
  try {
    // Use 32-byte Ed25519 private key (first 32 bytes of the secp256k1 key)
    const privateKeyHex = PRIVATE_KEY.replace('0x', '');
    const signerKeyBytes = Buffer.from(privateKeyHex.slice(0, 64), 'hex'); // First 32 bytes
    
    console.log(`Private key length: ${signerKeyBytes.length} bytes`);
    
    const signer = new NobleEd25519Signer(signerKeyBytes);
    console.log('✅ Created Ed25519 signer');

    // Data options with current timestamp
    const timestamp = Math.floor(Date.now() / 1000);
    const dataOptions = {
      fid: FID,
      network: FarcasterNetwork.MAINNET,
      timestamp: timestamp // Add explicit timestamp
    };

    console.log('Data options:', dataOptions);

    // Create the UserData message
    console.log('📝 Creating UserData message...');
    const userDataResult = await makeUserDataAdd(
      { type: UserDataType.USERNAME, value: NEW_NAME },
      dataOptions,
      signer
    );

    if (userDataResult.isErr()) {
      console.error('❌ Failed to create message:', userDataResult.error);
      return;
    }

    console.log('✅ UserData message created successfully');
    console.log('Message details:', {
      hash: Buffer.from(userDataResult.value.hash).toString('hex'),
      dataType: userDataResult.value.data?.type,
      fid: userDataResult.value.data?.fid,
      timestamp: userDataResult.value.data?.timestamp
    });

    // Try the most reliable hub endpoint
    console.log('\n🔄 Trying hub: juno.farcaster.xyz:3383 (insecure)');
    
    const hubClient = getInsecureHubRpcClient('juno.farcaster.xyz:3383');
    const metadata = new Metadata();
    
    const submitResult = await hubClient.submitMessage(userDataResult.value, metadata);

    if (submitResult.isOk()) {
      console.log('\n🎉 SUCCESS! Username set via hub!');
      console.log(`✅ Message hash: ${Buffer.from(submitResult.value.hash).toString('hex')}`);
      console.log(`✅ Your username should now be "${NEW_NAME}"`);
      
      console.log('\n🔍 Now try checking:');
      console.log('1. Refresh Warpcast and check your profile');
      console.log('2. Try changing username in Warpcast again');
      console.log(`3. Visit https://warpcast.com/${NEW_NAME}`);
    } else {
      console.log('\n❌ Submit failed:');
      console.log('Error code:', submitResult.error.errCode);
      console.log('Error message:', submitResult.error.message);
      
      // Check for specific errors
      if (submitResult.error.message.includes('duplicate')) {
        console.log('\n💡 This might mean the username is already set!');
        console.log('Try refreshing Warpcast to see if it worked.');
      }
    }

  } catch (error) {
    console.error('\n💥 Error:', error.message);
    console.log('\nDebug info:');
    console.log('- Check if your private key is 64 characters (32 bytes)');
    console.log('- Verify FID is correct');
    console.log('- Try running again in a few minutes');
  }
}

debugUsernameChange().catch(console.error);