const { 
  makeUserDataAdd,
  UserDataType,
  FarcasterNetwork,
  NobleEd25519Signer,
  getSSLHubRpcClient,
  Metadata
} = require('@farcaster/hub-nodejs');
require('dotenv').config();

async function submitMessage(resultPromise, hubUrls) {
  const result = await resultPromise;
  if (result.isErr()) {
    throw new Error(`Error creating message: ${result.error}`);
  }
  
  for (const hubUrl of hubUrls) {
    try {
      console.log(`Trying hub: ${hubUrl}`);
      const client = getSSLHubRpcClient(hubUrl);
      const metadata = new Metadata();

      const messageSubmitResult = await client.submitMessage(result.value, metadata);
      
      if (messageSubmitResult.isOk()) {
        console.log(`✅ Successfully submitted to hub: ${hubUrl}`);
        return { success: true, data: messageSubmitResult.value, hub: hubUrl };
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

async function publishUsername() {
  const PRIVATE_KEY = process.env.PRIVATE_KEY;
  const FID = parseInt(process.env.FID);
  const NEW_NAME = process.env.NEW_NAME;

  if (!PRIVATE_KEY || !FID || !NEW_NAME) {
    console.error('Missing required environment variables: PRIVATE_KEY, FID, NEW_NAME');
    process.exit(1);
  }

  console.log(`📡 Publishing username "${NEW_NAME}" to Farcaster hub for FID ${FID}...`);
  
  try {
    // Create Ed25519 signer for hub messages
    const signerKeyBytes = Buffer.from(PRIVATE_KEY.replace('0x', ''), 'hex');
    const signer = new NobleEd25519Signer(signerKeyBytes);

    // Data options for message creation
    const dataOptions = {
      fid: FID,
      network: FarcasterNetwork.MAINNET,
    };

    // Try multiple hub endpoints
    const hubUrls = [
      'hoyt.farcaster.xyz:2283',
      'nemes.farcaster.xyz:2283', 
      'lamia.farcaster.xyz:2283'
    ];

    // Submit UserData message
    const result = await submitMessage(
      makeUserDataAdd(
        { type: UserDataType.USERNAME, value: NEW_NAME },
        dataOptions,
        signer
      ),
      hubUrls
    );

    console.log('\n🎉 SUCCESS! Username published to Farcaster hub!');
    console.log(`✅ Your username "${NEW_NAME}" should now appear in Farcaster clients`);
    console.log(`✅ Used hub: ${result.hub}`);
    console.log('✅ Message ID:', result.data.hash);

  } catch (error) {
    console.error('\n💥 Failed to publish username:', error.message);
    console.log('\n⚠️  Your new name is still registered in the fname registry');
    console.log('🔄 You can try this script again or manually set your username in a Farcaster client');
    process.exit(1);
  }
}

publishUsername().catch(console.error);