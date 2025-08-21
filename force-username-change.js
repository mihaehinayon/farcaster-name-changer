const { 
  makeUserDataAdd,
  UserDataType,
  FarcasterNetwork,
  NobleEd25519Signer,
  getSSLHubRpcClient,
  getInsecureHubRpcClient,
  Metadata
} = require('@farcaster/hub-nodejs');
require('dotenv').config();

async function forceUsernameChange() {
  const PRIVATE_KEY = process.env.PRIVATE_KEY;
  const FID = parseInt(process.env.FID);
  const NEW_NAME = process.env.NEW_NAME;

  console.log(`🚀 Force setting username "${NEW_NAME}" via hub message...`);
  console.log(`FID: ${FID}`);
  
  try {
    // Create Ed25519 signer for hub messages
    const signerKeyBytes = Buffer.from(PRIVATE_KEY.replace('0x', ''), 'hex');
    const signer = new NobleEd25519Signer(signerKeyBytes);

    console.log('✅ Created Ed25519 signer');

    // Data options for message creation
    const dataOptions = {
      fid: FID,
      network: FarcasterNetwork.MAINNET,
    };

    console.log('✅ Set data options for MAINNET');

    // Create the UserData message
    console.log('📝 Creating UserData message...');
    const userDataResult = await makeUserDataAdd(
      { type: UserDataType.USERNAME, value: NEW_NAME },
      dataOptions,
      signer
    );

    if (userDataResult.isErr()) {
      throw new Error(`Failed to create UserData message: ${userDataResult.error}`);
    }

    console.log('✅ UserData message created successfully');
    
    // Try multiple hub configurations
    const hubConfigs = [
      { url: 'hub-grpc.pinata.cloud', ssl: true },
      { url: 'nemes.farcaster.xyz:2283', ssl: true },
      { url: 'hoyt.farcaster.xyz:2283', ssl: true },
      { url: 'lamia.farcaster.xyz:2283', ssl: true },
      { url: 'juno.farcaster.xyz:3383', ssl: false }
    ];

    for (const config of hubConfigs) {
      try {
        console.log(`\n🔄 Trying hub: ${config.url} (SSL: ${config.ssl})`);
        
        const hubClient = config.ssl 
          ? getSSLHubRpcClient(config.url) 
          : getInsecureHubRpcClient(config.url);

        // Try to submit the message
        const metadata = new Metadata();
        const submitResult = await hubClient.submitMessage(userDataResult.value, metadata);

        if (submitResult.isOk()) {
          console.log(`\n🎉 SUCCESS! Username set via hub: ${config.url}`);
          console.log(`✅ Message hash: ${Buffer.from(submitResult.value.hash).toString('hex')}`);
          console.log(`✅ Your username should now be "${NEW_NAME}" across all Farcaster clients`);
          console.log('\n🔍 Check your profile at:');
          console.log(`   • https://warpcast.com/${NEW_NAME}`);
          console.log(`   • Your Warpcast profile settings`);
          return;
        } else {
          console.log(`❌ Submit failed: ${submitResult.error}`);
        }

      } catch (error) {
        console.log(`❌ Error with ${config.url}: ${error.message}`);
        
        // Check for specific error types
        if (error.message.includes('Name resolution failed')) {
          console.log('   → DNS resolution issue');
        } else if (error.message.includes('Call cancelled')) {
          console.log('   → Connection timeout');
        } else if (error.message.includes('UNAVAILABLE')) {
          console.log('   → Hub unavailable');
        }
        continue;
      }
    }

    throw new Error('Failed to submit to any hub');

  } catch (error) {
    console.error('\n💥 Failed to force username change:', error.message);
    console.log('\n📋 Current status:');
    console.log('✅ Your new name is registered to your FID');
    console.log('❌ Hub message failed');
    console.log('⏰ You can still switch manually in 7 days via Warpcast');
    console.log('🔄 Or try this script again later');
  }
}

forceUsernameChange().catch(console.error);