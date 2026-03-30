import { task } from 'hardhat/config'
import {ethers} from "hardhat";

// yarn hardhat buy --network testnet
// pnpm hardhat batchBuy --network testnet [--count 2|10|100|...]
// pnpm hardhat register --network testnet

task("register")
    .setAction(async (taskArgs, hre) => {
        let signers = await hre.ethers.getSigners()
        let owner = signers[0]

        const DOTPixelInstance = await hre.ethers.getContractAt("DOTPixel", "0x91595947E259c0552e6566dBfBF6CEcB67395983", owner)
        const tx = await DOTPixelInstance.register("0x91595947E259c0552e6566dBfBF6CEcB67395983");
        console.log(`✅ Message Sent [${hre.network.name}] register() to : ${tx.hash}`)
    });



// 大写 D 字母 12x15 网格，50 像素（拼成 DD 约 100 像素）
const LETTER_D_X = [
    0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0,
    1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11,
    1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11,
    11, 11, 11, 11, 11, 11, 11, 11,
    11, 11, 11, 11, 11,
];
const LETTER_D_Y = [
    0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14,
    0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0,
    14, 14, 14, 14, 14, 14, 14, 14, 14, 14, 14,
    1, 2, 3, 4, 5, 6, 7, 8,
    9, 10, 11, 12, 13,
];

/** 生成 N 个连在一起的随机坐标（从随机起点向上下左右随机扩散） */
function generateConnectedCoords(count: number): { x: number[]; y: number[] } {
    const toKey = (a: number, b: number) => `${a},${b}`;
    const used = new Set<string>();
    const list: [number, number][] = [];
    const dirs: [number, number][] = [[0, 1], [0, -1], [1, 0], [-1, 0]];

    const startX = Math.floor(Math.random() * 1000);
    const startY = Math.floor(Math.random() * 1000);
    used.add(toKey(startX, startY));
    list.push([startX, startY]);
    const frontier: [number, number][] = [[startX, startY]];

    while (list.length < count && frontier.length > 0) {
        const idx = Math.floor(Math.random() * frontier.length);
        const [cx, cy] = frontier[idx];
        const neighbors: [number, number][] = [];
        for (const [dx, dy] of dirs) {
            const nx = cx + dx;
            const ny = cy + dy;
            if (!used.has(toKey(nx, ny))) neighbors.push([nx, ny]);
        }
        if (neighbors.length === 0) {
            frontier.splice(idx, 1);
            continue;
        }
        const [nx, ny] = neighbors[Math.floor(Math.random() * neighbors.length)];
        used.add(toKey(nx, ny));
        list.push([nx, ny]);
        frontier.push([nx, ny]);
    }

    return {
        x: list.map((p) => p[0]),
        y: list.map((p) => p[1]),
    };
}

task("batchBuy")
    .addOptionalParam("count", "购买像素数量（任意正整数，如 2/10/100）", "10")
    .addOptionalParam("random", "是否随机生成坐标（true=随机，false=固定50像素）", "true")
    .setAction(async (taskArgs, hre) => {
        let signers = await hre.ethers.getSigners();
        let owner = signers[0];

        const isRandom = taskArgs.random !== "false";
        let x: number[], y: number[];

        if (isRandom) {
            const count = Math.max(1, parseInt(taskArgs.count, 10) || 10);
            ({ x, y } = generateConnectedCoords(count));
        } else {
            x = LETTER_D_X;
            y = LETTER_D_Y;
        }

        const DOTPixelInstance = await hre.ethers.getContractAt("DOTPixel", "0x91595947E259c0552e6566dBfBF6CEcB67395983", owner);

        const color = { r: 30, g: 30, b: 30 }; // 深灰
        const colors = x.map(() => color);

        const fee = await DOTPixelInstance.getAllFeeAmounts(x, y);
        console.log(`像素数量: ${x.length}, 总费用: ${fee}`);

        const tx = await DOTPixelInstance.batchBuyPixels(x, y, colors, { value: fee });
        console.log(`✅ Message Sent [${hre.network.name}] batchBuyPixels() tx: ${tx.hash}`);
    });

// pnpm hardhat set_config --network testnet
task("set_config")
    .setAction(async (taskArgs, hre) => {
        let signers = await hre.ethers.getSigners();
        let owner = signers[0];

        const DOTPixelInstance = await hre.ethers.getContractAt("DOTPixel", "0x91595947E259c0552e6566dBfBF6CEcB67395983", owner);
        // 5000, 20m, 20m
        const tx = await DOTPixelInstance.setConfig(5000, 20 * 60, 20 * 60);
        console.log(`✅ Message Sent [${hre.network.name}] setConfig() tx: ${tx.hash}`);
    });


// pnpm hardhat get_info --network testnet
task("get_info")
    .setAction(async (taskArgs, hre) => {
        let signers = await hre.ethers.getSigners();
        let owner = signers[0];

        const DOTPixelInstance = await hre.ethers.getContractAt("DOTPixel", "0x91595947E259c0552e6566dBfBF6CEcB67395983", owner);
        const currentRound = await DOTPixelInstance.currentRound();
        console.log(`✅ Message Sent [${hre.network.name}] currentRound: ${currentRound}`);

        const lastBoughtTime = await DOTPixelInstance.lastBoughtTime(currentRound);
        const blockTimestamp = await hre.ethers.provider.getBlock("latest");
        console.log(`✅ Message Sent [${hre.network.name}] blockTimestamp - lastBoughtTime: ${blockTimestamp?.timestamp - Number(lastBoughtTime)}`);


        const  pixels = await DOTPixelInstance.pixels(currentRound, 0, 0);
        console.log(`✅ Message Sent [${hre.network.name}] pixels: ${pixels}`);
    });

// pnpm hardhat snapshot --network testnet
task("snapshot")
    .setAction(async (taskArgs, hre) => {
        let signers = await hre.ethers.getSigners();
        let owner = signers[0];

        const DOTPixelInstance = await hre.ethers.getContractAt("DOTPixel", "0x91595947E259c0552e6566dBfBF6CEcB67395983", owner);
        const tx = await DOTPixelInstance.snapshot();
        console.log(`✅ Message Sent [${hre.network.name}] snapshot() tx: ${tx.hash}`);
    });

// pnpm hardhat claim_fomo_reward --network testnet
task("claim_fomo_reward")
    .setAction(async (taskArgs, hre) => {
        let signers = await hre.ethers.getSigners();
        let owner = signers[0];

        const DOTPixelInstance = await hre.ethers.getContractAt("DOTPixel", "0x91595947E259c0552e6566dBfBF6CEcB67395983", owner);
        const tx = await DOTPixelInstance.claimFomoReward();
        console.log(`✅ Message Sent [${hre.network.name}] claimFomoReward() tx: ${tx.hash}`);
    });