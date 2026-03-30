// SPDX-License-Identifier: GPL-3.0
pragma solidity ^0.8.28;

import {ReentrancyGuardUpgradeable} from "@openzeppelin/contracts-upgradeable/utils/ReentrancyGuardUpgradeable.sol";
import {OwnableUpgradeable} from "@openzeppelin/contracts-upgradeable/access/OwnableUpgradeable.sol";
import { Math } from "@openzeppelin/contracts/utils/math/Math.sol";


contract DOTPixel is ReentrancyGuardUpgradeable, OwnableUpgradeable {
    uint256 internal constant BPS = 1000;
    uint256 internal constant INIT_PRICE = 100000000000000000;
    uint256 internal constant PROTOCOL_FEE_BPS = 20;
    uint256 internal constant PREMIUM_BPS = 1350;
    uint256 public fomoRewardPixelAmountThreshold = 150000;
    uint256 public fomoRewardTimeThreshold = 12 hours;
    uint256 public contributorRewardTimeThreshold = 12 hours;

    struct Color {
        uint8 r;
        uint8 g;
        uint8 b;
    }

    struct Pixel {
        address owner;
        uint256 price;
    }

    struct Player {
        uint256 points;
        uint256 lastAccRewardPerPoint; // 上次领取时的累积奖励系数
    }

    // Snapshot data for each period
    uint256 public currentPeriodStart;               
    uint256 public currentPeriodIndex = 0;                     

     struct PeriodSnapshot {
        uint256 totalPointsAtEnd;
        uint256 rewardPoolForThisPeriod;
        uint256 accRewardPerPoint; // 该 period 结束时累积的每点奖励系数
        uint256 timestamp;
        bool finalized;
    }


    mapping(uint256 => uint256) public fomoRewardPools;
    mapping(address => bool) public isRegistered;
    mapping(address => address) public inviter;


    uint256 public currentRound = 0;
    uint256 public totalPoints = 0;
    mapping(uint256 => mapping(uint256 => mapping(uint256 => Pixel))) public pixels;
    // Whether contributor reward pool is active for current round
    mapping(uint256 => bool) public isActiveContributorRewardPool;
    // Last buyer of current round
    mapping(uint256 => address) public lastBuyer;
    // Last buy timestamp of current round
    mapping(uint256 => uint256) public lastBoughtTime;
    // Total pixels bought in current round
    mapping(uint256 => uint256) public totalBoughtAmountRound;


    mapping(uint256 => PeriodSnapshot) public periods;
    mapping(address => Player) public players;

    uint256 public protocolFeeClaimable;
    mapping(address => uint256) public principalClaimable;
    mapping(address => uint256) public premiumClaimable;
    mapping(address => uint256) public inviterRewardClaimable;

    event Registered(address indexed user, address indexed inviter);
    event BatchPixelsBought(address indexed user, address indexed inviter, uint256 indexed round, uint256[] x, uint256[] y, Color[] colors, uint256 totalValue, uint256 totalInviterReward);
    event PixelPremiumDistributed(address indexed lastOwner, uint256 indexed round, uint256 x, uint256 y, uint256 lastPrice, uint256 premiumToSeller);
    event PeriodFinalized(uint256 indexed periodIndex, uint256 totalPointsAtEnd, uint256 rewardPoolForThisPeriod);
    event FomoRewardClaimed(address indexed user, uint256 totalReward);
    event ContributorRewardClaimed(address indexed user, uint256 totalReward);
    event ProtocolFeeClaimed(address indexed to, uint256 amount);
    event Claimed(address indexed to, uint256 principal, uint256 premium, uint256 inviterReward);

    function initialize(address _initialOwner, uint256 _fomoRewardPixelAmountThreshold, uint256 _fomoRewardTimeThreshold, uint256 _contributorRewardTimeThreshold) public initializer {
        __Ownable_init(_initialOwner);
        __ReentrancyGuard_init();
        fomoRewardPixelAmountThreshold = _fomoRewardPixelAmountThreshold;
        fomoRewardTimeThreshold = _fomoRewardTimeThreshold;
        contributorRewardTimeThreshold = _contributorRewardTimeThreshold;
    }


    function setConfig(uint256 _fomoRewardPixelAmountThreshold, uint256 _fomoRewardTimeThreshold, uint256 _contributorRewardTimeThreshold) external onlyOwner {
        fomoRewardPixelAmountThreshold = _fomoRewardPixelAmountThreshold;
        fomoRewardTimeThreshold = _fomoRewardTimeThreshold;
        contributorRewardTimeThreshold = _contributorRewardTimeThreshold;
    }


    /**
     * @dev Register a user
     * @param _inviter Inviter address
     */
    function register(address _inviter) external nonReentrant {
        require(!isRegistered[msg.sender], "Already registered");
        require(inviter[msg.sender] == address(0), "Already registered");
        require(_inviter != msg.sender, "Cannot self-invite");

        isRegistered[msg.sender] = true;
        inviter[msg.sender] = _inviter;
        emit Registered(msg.sender, _inviter);
    }

    /**
     * @dev Internal: process one pixel for batch. Reads pixel once, no global SSTORE for protocol/fomo/contributor.
     * @return valueUsed fee for this pixel (caller must ensure total matches msg.value)
     * @return protocolFee amount to add to protocolFeeClaimable
     * @return fomoShare amount to add to fomoRewardPools
     * @return contributorShare amount to add to periods[].rewardPoolForThisPeriod
     * @return inviterReward amount to add to inviter's claimable (0 if no inviter)
     */
    function _buyPixelBatchItem(
        address buyer,
        uint256 x,
        uint256 y,
        uint256 round
    ) internal returns (uint256 valueUsed, uint256 protocolFee, uint256 fomoShare, uint256 contributorShare, uint256 inviterReward) {
        require(x < 1000 && y < 1000, "Invalid coord");

        Pixel storage px = pixels[round][x][y];
        address lastOwner = px.owner;
        uint256 lastPrice = px.price;
        bool isResale = lastPrice != 0;

        if (isResale) {
            uint256 currentPrice = Math.mulDiv(lastPrice, PREMIUM_BPS, BPS);
            protocolFee = Math.mulDiv(currentPrice, PROTOCOL_FEE_BPS, BPS);
            valueUsed = currentPrice + protocolFee;

            uint256 premiumAmount = currentPrice - lastPrice;
            uint256 toSeller = Math.mulDiv(premiumAmount, 750, BPS);
            principalClaimable[lastOwner] += lastPrice;
            premiumClaimable[lastOwner] += toSeller;

            emit PixelPremiumDistributed(lastOwner, round, x, y, lastPrice, toSeller);

            fomoShare = Math.mulDiv(premiumAmount, 200, BPS);

            if (inviter[buyer] != address(0)) {
                inviterReward = Math.mulDiv(premiumAmount, 25, BPS);
                inviterRewardClaimable[inviter[buyer]] += inviterReward;
                contributorShare = Math.mulDiv(premiumAmount, 25, BPS);
            } else {
                contributorShare = Math.mulDiv(premiumAmount, 50, BPS);
            }
            px.price = currentPrice;
        } else {
            // 初次购买：FOMO 50%, 贡献奖池 10%, 协议收入 42%(40%+2%)
            uint256 initPrice = INIT_PRICE;
            protocolFee = Math.mulDiv(initPrice, 400, BPS) + (initPrice * PROTOCOL_FEE_BPS) / BPS; // 40%+2%
            fomoShare = Math.mulDiv(initPrice, 500, BPS); // 50%
            contributorShare = Math.mulDiv(initPrice, 100, BPS); // 10%

            valueUsed = initPrice + (initPrice * PROTOCOL_FEE_BPS) / BPS;
            px.price = initPrice;
        }

        px.owner = buyer;
    }

    /**
     * @dev Batch buy pixels. msg.value must equal getAllFeeAmounts(x, y). Emits a single BatchPixelsBought event.
     * @param x X coordinates
     * @param y Y coordinates
     * @param colors Pixel colors
     */
    function batchBuyPixels(uint256[] memory x, uint256[] memory y, Color[] memory colors) external payable nonReentrant {
        require(isRegistered[msg.sender], "Not registered");
        require(x.length == y.length && x.length == colors.length, "Invalid input");
        if (totalBoughtAmountRound[currentRound] >= fomoRewardPixelAmountThreshold
                    &&
                    block.timestamp - lastBoughtTime[currentRound] >= fomoRewardTimeThreshold) {
            revert("No more purchases allowed until FOMO reward is claimed");
        }

        uint256 len = x.length;
        uint256 round = currentRound;
        uint256 periodIdx = currentPeriodIndex;

        // Handle new round - if we just entered a new round and current period is finalized, advance to new period
        if (round > 0 && periods[currentPeriodIndex].finalized) {
            uint256 prevAccReward = periods[currentPeriodIndex].accRewardPerPoint;
            currentPeriodIndex++;
            currentPeriodStart = block.timestamp;
            periodIdx = currentPeriodIndex;
            periods[currentPeriodIndex] = PeriodSnapshot({
                totalPointsAtEnd: 0,
                rewardPoolForThisPeriod: 0,
                accRewardPerPoint: prevAccReward,
                timestamp: 0,
                finalized: false
            });
        }

        uint256 totalProtocolFee;
        uint256 totalFomo;
        uint256 totalContributor;
        uint256 totalInviterReward;
        uint256 totalValueUsed;
        for (uint256 i; i < len;) {
            (uint256 valueUsed, uint256 pf, uint256 fomo, uint256 contrib, uint256 inviterReward) =
                _buyPixelBatchItem(msg.sender, x[i], y[i], round);
            unchecked {
                totalProtocolFee += pf;
                totalFomo += fomo;
                totalContributor += contrib;
                totalInviterReward += inviterReward;
                totalValueUsed += valueUsed;
                ++i;
            }
        }

        require(totalValueUsed == msg.value, "input amount is not correct");
        protocolFeeClaimable += totalProtocolFee;
        fomoRewardPools[round] += totalFomo;
        periods[periodIdx].rewardPoolForThisPeriod += totalContributor;

        lastBuyer[round] = msg.sender;
        lastBoughtTime[round] = block.timestamp;
        totalBoughtAmountRound[round] += len;
        players[msg.sender].points += len * 100;
        totalPoints += len * 100;

        if (totalBoughtAmountRound[round] >= fomoRewardPixelAmountThreshold && !isActiveContributorRewardPool[round]) {
            isActiveContributorRewardPool[round] = true;
            currentPeriodStart = block.timestamp;
        }

        address inviterAddress = inviter[msg.sender];
        emit BatchPixelsBought(msg.sender, inviterAddress, round, x, y, colors, msg.value, totalInviterReward);
    }

    /**
     * @dev Owner claims accumulated protocol fees (no transfer during buy, claim here).
     */
    function claimProtocolFee() external onlyOwner nonReentrant {
        uint256 amount = protocolFeeClaimable;
        require(amount > 0, "Nothing to claim");
        protocolFeeClaimable = 0;
        (bool success,) = payable(owner()).call{value: amount}("");
        require(success, "Transfer failed");
        emit ProtocolFeeClaimed(owner(), amount);
    }

    /**
     * @dev Anyone with claimable balance (ex pixel owners, inviters) claims their share.
     */
    function claim() external nonReentrant {
        uint256 principal = principalClaimable[msg.sender];
        uint256 premium = premiumClaimable[msg.sender];
        uint256 inviterReward = inviterRewardClaimable[msg.sender];
        uint256 total = principal + premium + inviterReward;
        require(total > 0, "Nothing to claim");
        principalClaimable[msg.sender] = 0;
        premiumClaimable[msg.sender] = 0;
        inviterRewardClaimable[msg.sender] = 0;
        (bool success,) = payable(msg.sender).call{value: total}("");
        require(success, "Transfer failed");
        emit Claimed(msg.sender, principal, premium, inviterReward);
    }


    /**
     * @dev Claim FOMO reward
     */
    function claimFomoReward() external nonReentrant {
        require(isRegistered[msg.sender], "Not registered");
        require(totalBoughtAmountRound[currentRound] >= fomoRewardPixelAmountThreshold, "Total bought amount is not enough");
        require(block.timestamp - lastBoughtTime[currentRound] >= fomoRewardTimeThreshold, "Must meet time threshold");
        uint256 fomoReward = fomoRewardPools[currentRound];
        address winner = lastBuyer[currentRound];
        (bool success,) = winner.call{value: fomoReward}("");
        require(success, "Transfer fomo reward failed");

        currentRound++;
        emit FomoRewardClaimed(winner, fomoReward);
    }


    function claimContributorReward() external nonReentrant {
        require(isRegistered[msg.sender], "Not registered");

        Player storage p = players[msg.sender];

        // Check if any finalized period exists
        bool hasFinalizedPeriod = currentPeriodIndex > 0;
        require(hasFinalizedPeriod || totalBoughtAmountRound[currentRound] >= fomoRewardPixelAmountThreshold,
            "Total bought amount is not enough");

        uint256 currentAccReward = periods[currentPeriodIndex].accRewardPerPoint;
        if (currentPeriodIndex > 0 && periods[currentPeriodIndex].finalized) {
            currentAccReward = periods[currentPeriodIndex - 1].accRewardPerPoint;
        }

        // Require that there is actually a new reward to claim
        require(p.lastAccRewardPerPoint < currentAccReward, "Already claimed");

        uint256 share = (p.points * (currentAccReward - p.lastAccRewardPerPoint)) / 1e12;
        require(share > 0, "No reward to claim");

        p.lastAccRewardPerPoint = currentAccReward;
        (bool success,) = payable(msg.sender).call{value: share}("");
        require(success, "Transfer failed");
        emit ContributorRewardClaimed(msg.sender, share);
    }



    /**
     * @dev Snapshot / finalize current period when conditions are met
     * @dev Catches up multiple periods if time has passed
     */
    function snapshot() external nonReentrant {
        // Allow snapshot if pool was activated OR if any period has accumulated rewards
        bool hasAccumulatedRewards = periods[currentPeriodIndex].rewardPoolForThisPeriod > 0;
        if (currentPeriodIndex > 0) {
            hasAccumulatedRewards = hasAccumulatedRewards || periods[currentPeriodIndex - 1].finalized;
        }

        bool canSnapshot = isActiveContributorRewardPool[currentRound] || hasAccumulatedRewards;

        require(canSnapshot, "Contributor reward pool not active");

        // If current period is already finalized, skip snapshot
        if (periods[currentPeriodIndex].finalized) {
            return;
        }

        uint256 periodsToFinalize = (block.timestamp - currentPeriodStart) / contributorRewardTimeThreshold;

        require(periodsToFinalize > 0, "Time threshold not reached");

        uint256 prevAccReward = currentPeriodIndex > 0 ? periods[currentPeriodIndex - 1].accRewardPerPoint : 0;

        for (uint256 k = 0; k < periodsToFinalize; k++) {
            PeriodSnapshot storage snap = periods[currentPeriodIndex];
            uint256 periodEndTime = currentPeriodStart + contributorRewardTimeThreshold;
            snap.totalPointsAtEnd = totalPoints;
            snap.timestamp = periodEndTime;
            snap.finalized = true;

            if (snap.totalPointsAtEnd > 0) {
                snap.accRewardPerPoint = prevAccReward + (snap.rewardPoolForThisPeriod * 1e12) / snap.totalPointsAtEnd;
            } else {
                snap.accRewardPerPoint = prevAccReward;
            }
            prevAccReward = snap.accRewardPerPoint;

            emit PeriodFinalized(currentPeriodIndex, snap.totalPointsAtEnd, snap.rewardPoolForThisPeriod);

            currentPeriodIndex++;
            currentPeriodStart = periodEndTime;

            periods[currentPeriodIndex] = PeriodSnapshot({
                totalPointsAtEnd: 0,
                rewardPoolForThisPeriod: 0,
                accRewardPerPoint: prevAccReward,
                timestamp: 0,
                finalized: false
            });
        }
    }

    /// Pending claimable rewards (estimate) for a player
    function getPendingRewards(address player) public view returns (uint256) {
        Player memory p = players[player];
        uint256 currentAccReward = periods[currentPeriodIndex].accRewardPerPoint;
        if (currentPeriodIndex > 0 && periods[currentPeriodIndex].finalized) {
            currentAccReward = periods[currentPeriodIndex - 1].accRewardPerPoint;
        }
        if (p.lastAccRewardPerPoint >= currentAccReward) return 0;
        return (p.points * (currentAccReward - p.lastAccRewardPerPoint)) / 1e12;
    }

    function getAllFeeAmounts(uint256[] memory x, uint256[] memory y) public view returns (uint256 totalFee) {
        require(x.length == y.length, "Invalid input");
        for (uint256 i = 0; i < x.length; i++) {
            totalFee += getFeeAmount(x[i], y[i]);
        }
        return totalFee;
    }

    function getFeeAmount(uint256 x, uint256 y) public view returns (uint256) {
        if (isAlreadyBought(x, y)) {
            uint256 currentPrice = Math.mulDiv(pixels[currentRound][x][y].price, PREMIUM_BPS, BPS);
            uint256 protocolFee = Math.mulDiv(currentPrice, PROTOCOL_FEE_BPS, BPS);
            return protocolFee + currentPrice;
        } else {
            return INIT_PRICE + (INIT_PRICE * PROTOCOL_FEE_BPS) / BPS;
        }
    }


    function isAlreadyBought(uint256 x, uint256 y) public view returns (bool) {
        return pixels[currentRound][x][y].owner != address(0) || pixels[currentRound][x][y].price > 0;
    }

    function isExistInviter(address user) public view returns (bool) {
        return inviter[user] != address(0);
    }

    function getLastBoughtTime() public view returns (uint256) {
        return lastBoughtTime[currentRound];
    }
}
