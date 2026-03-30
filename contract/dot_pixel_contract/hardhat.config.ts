import { HardhatUserConfig } from 'hardhat/config';
import '@nomicfoundation/hardhat-toolbox';
import '@nomicfoundation/hardhat-foundry';
import '@nomicfoundation/hardhat-verify';
import 'hardhat-contract-sizer';
import 'hardhat-deploy';
import 'dotenv/config';
import './tasks';

const accounts = process.env.PRIVATE_KEY
    ? [process.env.PRIVATE_KEY as string]
    : { mnemonic: process.env.MNEMONIC as string };
const enableFork = process.env.ENABLE_FORK === 'true';

const config: HardhatUserConfig = {
    paths: {
        artifacts: './artifacts_hardhat',
    },
    networks: {
        // hardhat: {
        //     forking: {
        //         url: `https://hoodi.infura.io/v3/${process.env.INFURA_API_KEY}`,
        //         enabled: enableFork,
        //     },
        // },
        mainnet: {
            url: `https://rpc.mevblocker.io/noreverts`,
            accounts,
            chainId: 1,
        },
        testnet: {
            url: `https://services.polkadothub-rpc.com/testnet`,
            accounts,
            chainId: 420420417,
        },
    },
    etherscan: {
        apiKey: process.env.ETHERSCAN_API_KEY ?? '',
    },
    sourcify: {
        enabled: true,
    },
    namedAccounts: {
        deployer: {
            default: 0,
        },
    },
    solidity: {
        compilers: [
            {
                version: '0.8.28',
                settings: {
                    optimizer: {
                        enabled: true,
                        runs: 200,
                    },
                    viaIR: true,
                },
            },
        ],
    },
    contractSizer: {
        alphaSort: true,
        disambiguatePaths: false,
        runOnCompile: !!process.env.RUN_ON_COMPILE,
        strict: true,
    },
};

export default config;
