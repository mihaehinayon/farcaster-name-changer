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

async function submitMessage(resultPromise, hubClient) {
  const result = await resultPromise;
  if (result.isErr()) {
    throw new Error(`Error creating message: ${result.error}`);
  }
  
  const messageSubmitResult = await hubClient.submitMessage(result.value);
  if (messageSubmitResult.isErr()) {
    throw new Error(`Error submitting message to hub: ${messageSubmitResult.error}`);
  }
  
  return messageSubmitResult.value;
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

    // Hub configurations to try
    const hubConfigs = [
      { url: 'juno.farcaster.xyz:3383', ssl: false },
      { url: 'hoyt.farcaster.xyz:2283', ssl: true },
      { url: 'nemes.farcaster.xyz:2283', ssl: true },
      { url: 'lamia.farcaster.xyz:2283', ssl: true }
    ];

    for (const config of hubConfigs) {
      try {
        console.log(`Trying hub: ${config.url} (SSL: ${config.ssl})`);
        
        const hubClient = config.ssl 
          ? getSSLHubRpcClient(config.url) 
          : getInsecureHubRpcClient(config.url);

        // Submit UserData message
        const result = await submitMessage(
          makeUserDataAdd(
            { type: UserDataType.USERNAME, value: NEW_NAME },
            dataOptions,
            signer
          ),
          hubClient
        );

        console.log('\n🎉 SUCCESS! Username published to Farcaster hub!');
        console.log(`✅ Your username "${NEW_NAME}" should now appear in Farcaster clients`);
        console.log(`✅ Used hub: ${config.url}`);
        console.log('✅ Message hash:', Buffer.from(result.hash).toString('hex'));
        return;

      } catch (error) {
        console.log(`❌ Failed on ${config.url}: ${error.message}`);
        continue;
      }
    }

    throw new Error('Failed to submit to any hub');

  } catch (error) {
    console.error('\n💥 Failed to publish username:', error.message);
    console.log('\n⚠️  Your new name is still registered in the fname registry');
    console.log('🔄 You can try this script again or manually set your username in a Farcaster client');
    process.exit(1);
  }
}

publishUsername().catch(console.error);