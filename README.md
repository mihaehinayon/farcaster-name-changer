# Farcaster Name Changer

A complete toolkit to change your Farcaster username (fname) programmatically using the official Farcaster Hub SDK.

## What This Does

This repository contains scripts to perform the complete Farcaster username change process:

1. **Releases your current fname** from the fname registry
2. **Registers your new fname** to your FID  
3. **Makes the new name available** in Farcaster clients like Warpcast

## ⚠️ Important Notes

- **Username changes are limited to once per week** by Farcaster
- **You must use your Farcaster recovery phrase** (from Farcaster mobile app, not your wallet)
- **Keep your private keys secure** - never commit them to git
- **Test with a name you don't mind losing first**

## Quick Setup

1. **Clone and install:**
```bash
git clone https://github.com/mihaehinayon/farcaster-name-changer.git
cd farcaster-name-changer
npm install
```

2. **Set up environment:**
```bash
cp .env.example .env
```

3. **Edit `.env` with your details:**
```env
# Your Farcaster recovery phrase (from Farcaster mobile app)
RECOVERY_PHRASE=word1 word2 word3 word4 word5 word6 word7 word8 word9 word10 word11 word12

# Your Farcaster details
FID=123456
CUSTODY_ADDRESS=0x1234567890123456789012345678901234567890
CURRENT_NAME=yourcurrentname
NEW_NAME=yournewname

# This will be auto-generated
PRIVATE_KEY=
```

4. **Derive your private key:**
```bash
node derive-key.js
```
This will show you the private key to add to your `.env` file.

5. **Run the complete name change:**
```bash
node complete-fname-change.js
```

## Scripts Included

### Main Scripts

- **`complete-fname-change.js`** - Complete 3-step name change process (recommended)
- **`derive-key.js`** - Derive private key from your Farcaster recovery phrase
- **`change-farcaster-name.js`** - Simple direct name change (for advanced users)

### Utility Scripts

- **`publish-username.js`** - Just publish username to hub (if registry steps already done)
- **`publish-username-fixed.js`** - Alternative hub publishing with multiple endpoints
- **`force-username-change.js`** - Force username change with extensive hub retries

## How to Get Your Information

### 1. Farcaster Recovery Phrase
- **Farcaster mobile app** → Settings → Advanced → Recovery phrase
- **This is different from your wallet recovery phrase**
- **This is what controls your Farcaster custody address**

### 2. Your FID (Farcaster ID)
- Check your profile in any Farcaster client
- Or visit `https://warpcast.com/yourusername` and look for your FID number

### 3. Your Custody Address
- Warpcast → Settings → Advanced → Account → "Custody Address"
- This is the address that owns your Farcaster account

## Step-by-Step Process

### Step 1: Get Your Private Key
```bash
# Add your Farcaster recovery phrase to .env
RECOVERY_PHRASE=your twelve words here

# Run the derivation script
node derive-key.js

# Copy the private key it outputs to your .env file
```

### Step 2: Run the Name Change
```bash
# Make sure all details are correct in .env
node complete-fname-change.js
```

The script will:
1. ✅ Release your current name from the registry
2. ✅ Register your new name to your FID
3. ✅ Publish the change to Farcaster hubs

### Step 3: Activate in Warpcast
- Go to Warpcast Settings → Profile
- You should see your new name as an option
- Select it to activate (may have cooldown if recently changed)

## Troubleshooting

### "Username cannot be changed for X more days"
- Normal if you've changed your name in the last week
- Your new name is registered and reserved - just wait for cooldown

### "TOO_MANY_NAMES" error
- Use `complete-fname-change.js` which handles releasing current names first

### "UNAUTHORIZED" error
- Check that your private key matches your custody address
- Verify your FID is correct
- Make sure you're using the Farcaster recovery phrase, not wallet phrase

### Hub connection errors
- Try again later - hub connectivity can be intermittent
- The name registration usually works even if hub publishing fails
- You can manually activate in Warpcast settings

### "Private key does not control custody address"
- You're using the wrong recovery phrase
- Use the phrase from **Farcaster mobile app**, not your wallet

## How It Works

This follows the official Farcaster protocol:

1. **EIP-712 Signatures** - Sign username proofs with your custody address
2. **Fname Registry API** - Release and register names via `fnames.farcaster.xyz`
3. **Hub Messages** - Publish UserData messages to Farcaster network
4. **Client Integration** - Names become available in Warpcast and other clients

## Security Best Practices

- ✅ The `.env` file is gitignored to protect your keys
- ✅ Never commit private keys or recovery phrases to git
- ✅ Consider rotating your custody address after using this
- ✅ Only run these scripts on trusted computers
- ✅ Double-check all environment variables before running

## Files Overview

```
farcaster-name-changer/
├── complete-fname-change.js    # Main script (use this)
├── derive-key.js              # Get private key from recovery phrase  
├── change-farcaster-name.js   # Direct name change
├── publish-username.js        # Hub publishing only
├── package.json              # Dependencies
├── .env.example              # Environment template
├── .gitignore               # Protects your keys
└── README.md                # This file
```

## Dependencies

- `@farcaster/hub-nodejs` - Official Farcaster Hub SDK
- `ethers` - Ethereum utilities for signing
- `dotenv` - Environment variable management

## Example Usage

```bash
# 1. Setup
npm install
cp .env.example .env

# 2. Add your Farcaster recovery phrase to .env
# RECOVERY_PHRASE=word1 word2 word3 ...

# 3. Get your private key
node derive-key.js

# 4. Add the private key to .env and set your names
# PRIVATE_KEY=0x...
# CURRENT_NAME=oldname
# NEW_NAME=newname

# 5. Change your name
node complete-fname-change.js
```

## Contributing

Feel free to submit issues or pull requests if you find bugs or have improvements!

## License

MIT License - Use and modify as needed.

## Disclaimer

This script interacts with your Farcaster account using your private keys. Use at your own risk and always backup your recovery information. The authors are not responsible for any loss of funds or account access.