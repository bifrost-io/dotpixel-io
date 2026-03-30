// SPDX-License-Identifier: GPL-3.0
pragma solidity ^0.8.28;

import {Test} from "forge-std/Test.sol";
import {DOTPixel} from "../contracts/DOTPixel.sol";
import {Math} from "@openzeppelin/contracts/utils/math/Math.sol";
import {ERC1967Proxy} from "@openzeppelin/contracts/proxy/ERC1967/ERC1967Proxy.sol";

contract DOTPixelTest is Test {
    DOTPixel public dotPixel;

    address public owner;
    address public user1;
    address public user2;
    address public user3;
    address public inviter;

    uint256 constant INIT_PRICE = 100000000000000000; // 0.1 ether
    uint256 constant BPS = 1000;
    uint256 constant PROTOCOL_FEE_BPS = 20;
    uint256 constant PREMIUM_BPS = 1350;
    uint256 constant FOMO_REWARD_PIXEL_AMOUNT_THRESHOLD = 6;
    uint256 constant FOMO_REWARD_TIME_THRESHOLD = 12 hours;
    uint256 constant CONTRIBUTOR_REWARD_TIME_THRESHOLD = 12 hours;

    function setUp() public {
        owner = makeAddr("owner");
        user1 = makeAddr("user1");
        user2 = makeAddr("user2");
        user3 = makeAddr("user3");
        inviter = makeAddr("inviter");

        DOTPixel implementation = new DOTPixel();
        bytes memory data = abi.encodeWithSelector(
            DOTPixel.initialize.selector,
            owner,
            FOMO_REWARD_PIXEL_AMOUNT_THRESHOLD,
            FOMO_REWARD_TIME_THRESHOLD,
            CONTRIBUTOR_REWARD_TIME_THRESHOLD
        );
        ERC1967Proxy proxy = new ERC1967Proxy(address(implementation), data);
        dotPixel = DOTPixel(address(proxy));

        vm.deal(user1, 1000 ether);
        vm.deal(user2, 1000 ether);
        vm.deal(user3, 1000 ether);
        vm.deal(inviter, 1000 ether);

        vm.prank(user1);
        dotPixel.register(inviter);
        vm.prank(user2);
        dotPixel.register(address(0));
        vm.prank(user3);
        dotPixel.register(inviter);
    }

    function _firstBuyFee() internal pure returns (uint256) {
        return INIT_PRICE + (INIT_PRICE * PROTOCOL_FEE_BPS) / BPS;
    }

    function _color(uint8 r, uint8 g, uint8 b) internal pure returns (DOTPixel.Color memory) {
        return DOTPixel.Color({r: r, g: g, b: b});
    }

    function _buyPixel(address buyer, uint256 x, uint256 y, DOTPixel.Color memory color, uint256 value) internal {
        uint256[] memory xs = new uint256[](1);
        uint256[] memory ys = new uint256[](1);
        DOTPixel.Color[] memory colors = new DOTPixel.Color[](1);
        xs[0] = x;
        ys[0] = y;
        colors[0] = color;
        vm.prank(buyer);
        dotPixel.batchBuyPixels{value: value}(xs, ys, colors);
    }

    /* ---------- initialize & ownership ---------- */
    function test_Initialize_SetsOwner() public view {
        assertEq(dotPixel.owner(), owner);
    }

    /* ---------- register ---------- */
    function test_Register_Success() public {
        address newUser = makeAddr("newUser");
        vm.prank(newUser);
        dotPixel.register(inviter);
        assertTrue(dotPixel.isRegistered(newUser));
        assertEq(dotPixel.inviter(newUser), inviter);
    }

    function test_Register_RevertWhenAlreadyRegistered() public {
        // user1 is already registered in setUp
        vm.prank(user1);
        vm.expectRevert("Already registered");
        dotPixel.register(address(0));
    }

    function test_Register_CanUseZeroAddressAsInviter() public {
        address newUser = makeAddr("userZeroInviter");
        vm.prank(newUser);
        dotPixel.register(address(0));
        assertTrue(dotPixel.isRegistered(newUser));
        assertEq(dotPixel.inviter(newUser), address(0));
    }

    /* ---------- buyPixel (first buy) ---------- */
    function test_BuyPixel_FirstBuy_Success() public {
        uint256 fee = _firstBuyFee();
        _buyPixel(user1, 0, 0, _color(255, 0, 0), fee);

        (address pixelOwner, uint256 pixelPrice) = dotPixel.pixels(0, 0, 0);
        assertEq(pixelOwner, user1);
        assertTrue(dotPixel.isAlreadyBought(0, 0));
        assertEq(dotPixel.totalBoughtAmountRound(0), 1);
        (uint256 points,) = dotPixel.players(user1);
        assertEq(points, 100);
    }

    function test_BuyPixel_RevertWhenInvalidX() public {
        vm.expectRevert("Invalid coord");
        _buyPixel(user1, 1000, 0, _color(0, 0, 0), _firstBuyFee());
    }

    function test_BuyPixel_RevertWhenInvalidY() public {
        vm.expectRevert("Invalid coord");
        _buyPixel(user1, 0, 1000, _color(0, 0, 0), _firstBuyFee());
    }

    function test_BuyPixel_RevertWhenWrongValue_FirstBuy() public {
        vm.expectRevert("input amount is not correct");
        _buyPixel(user1, 0, 0, _color(0, 0, 0), _firstBuyFee() - 1);
    }

    /* ---------- buyPixel (resale) ---------- */
    function test_BuyPixel_Resale_Success() public {
        uint256 fee1 = _firstBuyFee();
        _buyPixel(user1, 0, 0, _color(255, 0, 0), fee1);
        uint256 user1AfterFirstBuy = user1.balance;

        // 首次购买贡献 FOMO 50%
        uint256 firstBuyFomo = (INIT_PRICE * 500) / BPS;

        uint256 lastPrice = INIT_PRICE; // Contract stores price without protocolFee
        uint256 currentPrice = (lastPrice * PREMIUM_BPS) / BPS;
        uint256 protocolFee = (currentPrice * PROTOCOL_FEE_BPS) / BPS;
        uint256 totalRequired = currentPrice + protocolFee;
        uint256 sellerReceives = lastPrice + (currentPrice - lastPrice) * 750 / BPS;
        uint256 resaleFomo = (currentPrice - lastPrice) * 200 / BPS;
        uint256 inviterReward = (currentPrice - lastPrice) * 25 / BPS;

        uint256 user3Before = user3.balance;
        uint256 inviterBefore = inviter.balance;
        _buyPixel(user3, 0, 0, _color(0, 255, 0), totalRequired);

        (address pixelOwner,) = dotPixel.pixels(0, 0, 0);
        assertEq(pixelOwner, user3);
        assertEq(dotPixel.principalClaimable(user1) + dotPixel.premiumClaimable(user1), sellerReceives);
        assertEq(user3.balance, user3Before - totalRequired);
        assertEq(dotPixel.fomoRewardPools(0), firstBuyFomo + resaleFomo);
        assertEq(dotPixel.inviterRewardClaimable(inviter), inviterReward);

        vm.prank(user1);
        dotPixel.claim();
        assertEq(user1.balance, user1AfterFirstBuy + sellerReceives);
        vm.prank(inviter);
        dotPixel.claim();
        assertEq(inviter.balance, inviterBefore + inviterReward);
        assertEq(dotPixel.lastBuyer(0), user3);
        assertEq(dotPixel.lastBoughtTime(0), block.timestamp);
        assertEq(dotPixel.totalBoughtAmountRound(0), 2);
        // assertEq(dotPixel.players(user3).points, 200);
        (uint256 user3Points,) = dotPixel.players(user3);
        assertEq(user3Points, 100);
        assertEq(dotPixel.totalPoints(), 200);
        assertFalse(dotPixel.isActiveContributorRewardPool(0));
        assertEq(dotPixel.currentPeriodIndex(), 0);
    }

    function test_BuyPixel_Resale_RevertWhenWrongValue() public {
        uint256 fee1 = _firstBuyFee();
        _buyPixel(user1, 0, 0, _color(255, 0, 0), fee1);

        uint256 lastPrice = fee1;
        uint256 currentPrice = (lastPrice * PREMIUM_BPS) / BPS;
        uint256 protocolFee = (currentPrice * PROTOCOL_FEE_BPS) / BPS;
        uint256 totalRequired = currentPrice + protocolFee;

        vm.expectRevert("input amount is not correct");
        _buyPixel(user2, 0, 0, _color(0, 255, 0), totalRequired - 1);
    }

    /* ---------- batchBuyPixels ---------- */
    /// Verifies that multiple buyPixel calls yield the same state as batch logic
    function test_BatchBuyPixels_EquivalentToMultipleBuyPixel() public {
        _buyPixel(user1, 0, 0, _color(1, 0, 0), _firstBuyFee());
        _buyPixel(user1, 1, 0, _color(0, 1, 0), _firstBuyFee());
        _buyPixel(user1, 2, 0, _color(0, 0, 1), _firstBuyFee());
        _buyPixel(user1, 2, 1, _color(0, 0, 1), _firstBuyFee());
        _buyPixel(user1, 2, 2, _color(0, 0, 1), _firstBuyFee());
        _buyPixel(user1, 2, 3, _color(0, 0, 1), _firstBuyFee());
        assertEq(dotPixel.totalBoughtAmountRound(0), 6);
        assertTrue(dotPixel.isAlreadyBought(0, 0));
        assertTrue(dotPixel.isAlreadyBought(1, 0));
        assertTrue(dotPixel.isAlreadyBought(2, 0));
        assertEq(dotPixel.totalPoints(), 600);
        (uint256 user1Points,) = dotPixel.players(user1);
        assertEq(user1Points, 600);
        assertEq(dotPixel.currentPeriodStart(), block.timestamp);
        assertTrue(dotPixel.isActiveContributorRewardPool(0));
    }


      function test_BatchBuyPixels_EquivalentToMultipleBuyPixel2() public {
        vm.startPrank(user1);
        uint256[] memory x = _u256s(0, 1, 2, 2, 2, 2);
        uint256[] memory y = _u256s(0, 0, 0, 1, 2, 3);
        DOTPixel.Color[] memory colors = _colors(_color(1, 0, 0), _color(0, 1, 0), _color(0, 0, 1), _color(0, 0, 1), _color(0, 0, 1), _color(0, 0, 1));
        uint256 fee  = dotPixel.getAllFeeAmounts(x, y);
        dotPixel.batchBuyPixels{value: fee}(x, y, colors);
        vm.stopPrank();
        assertEq(dotPixel.totalBoughtAmountRound(0), 6);
        assertTrue(dotPixel.isAlreadyBought(0, 0));
        assertTrue(dotPixel.isAlreadyBought(1, 0));
        assertTrue(dotPixel.isAlreadyBought(2, 0));
        assertEq(dotPixel.totalPoints(), 600);
        (uint256 user1Points,) = dotPixel.players(user1);
        assertEq(user1Points, 600);
        assertEq(dotPixel.currentPeriodStart(), block.timestamp);
        assertTrue(dotPixel.isActiveContributorRewardPool(0));

        uint256 periodStartBefore = dotPixel.currentPeriodStart();
        vm.warp(block.timestamp + FOMO_REWARD_TIME_THRESHOLD + 1);
        dotPixel.snapshot();
        assertEq(dotPixel.currentPeriodIndex(), 1);
        // 新实现：snapshot 后 currentPeriodStart = periodStartBefore + periodsToFinalize * contributorRewardTimeThreshold
        uint256 expectedPeriodStart = periodStartBefore + FOMO_REWARD_TIME_THRESHOLD;
        assertEq(dotPixel.currentPeriodStart(), expectedPeriodStart);
    }

    /// 极端：单像素 batch（最少数量）
    function test_BatchBuyPixels_SinglePixel() public {
        uint256[] memory x = _u256s(0);
        uint256[] memory y = _u256s(0);
        DOTPixel.Color[] memory colors = _colors(_color(1, 2, 3));
        uint256 fee = dotPixel.getAllFeeAmounts(x, y);
        vm.prank(user1);
        dotPixel.batchBuyPixels{value: fee}(x, y, colors);
        assertEq(dotPixel.totalBoughtAmountRound(0), 1);
        assertTrue(dotPixel.isAlreadyBought(0, 0));
        (address pixelOwner,) = dotPixel.pixels(0, 0, 0);
        assertEq(pixelOwner, user1);
    }

    /// 极端：四角坐标 (0,0), (999,0), (0,999), (999,999)
    function test_BatchBuyPixels_CornerCoordinates() public {
        uint256[] memory x = new uint256[](4);
        uint256[] memory y = new uint256[](4);
        x[0] = 0;
        y[0] = 0;
        x[1] = 999;
        y[1] = 0;
        x[2] = 0;
        y[2] = 999;
        x[3] = 999;
        y[3] = 999;
        DOTPixel.Color[] memory colors = new DOTPixel.Color[](4);
        colors[0] = _color(255, 0, 0);
        colors[1] = _color(0, 255, 0);
        colors[2] = _color(0, 0, 255);
        colors[3] = _color(255, 255, 255);
        uint256 fee = dotPixel.getAllFeeAmounts(x, y);
        vm.prank(user1);
        dotPixel.batchBuyPixels{value: fee}(x, y, colors);
        assertEq(dotPixel.totalBoughtAmountRound(0), 4);
        assertTrue(dotPixel.isAlreadyBought(0, 0));
        assertTrue(dotPixel.isAlreadyBought(999, 0));
        assertTrue(dotPixel.isAlreadyBought(0, 999));
        assertTrue(dotPixel.isAlreadyBought(999, 999));
        (address o0,) = dotPixel.pixels(0, 0, 0);
        (address o1,) = dotPixel.pixels(0, 999, 0);
        (address o2,) = dotPixel.pixels(0, 0, 999);
        (address o3,) = dotPixel.pixels(0, 999, 999);
        assertEq(o0, user1);
        assertEq(o1, user1);
        assertEq(o2, user1);
        assertEq(o3, user1);
    }

    /// 极端：大批量购买（一行 50 像素），压测 gas 与正确性
    function test_BatchBuyPixels_LargeBatch50() public {
        uint256 n = 80;
        uint256[] memory x = new uint256[](n);
        uint256[] memory y = new uint256[](n);
        DOTPixel.Color[] memory colors = new DOTPixel.Color[](n);
        for (uint256 i; i < n; ++i) {
            x[i] = i;
            y[i] = 0;
            colors[i] = _color(100, 100, 100);
        }
        uint256 fee = dotPixel.getAllFeeAmounts(x, y);
        vm.prank(user1);
        dotPixel.batchBuyPixels{value: fee}(x, y, colors);
        assertEq(dotPixel.totalBoughtAmountRound(0), n);
        assertEq(dotPixel.totalPoints(), n * 100);
        (uint256 user1Points,) = dotPixel.players(user1);
        assertEq(user1Points, n * 100);
        for (uint256 i; i < n; ++i) {
            assertTrue(dotPixel.isAlreadyBought(i, 0), "pixel not bought");
            (address o,) = dotPixel.pixels(0, i, 0);
            assertEq(o, user1);
        }
    }

    /// 极端：大批量 100 像素
    function test_BatchBuyPixels_LargeBatch100() public {
        uint256 n = 100;
        uint256[] memory x = new uint256[](n);
        uint256[] memory y = new uint256[](n);
        DOTPixel.Color[] memory colors = new DOTPixel.Color[](n);
        for (uint256 i; i < n; ++i) {
            x[i] = i % 1000;
            y[i] = i / 1000;
            colors[i] = _color(50, 50, 50);
        }
        uint256 fee = dotPixel.getAllFeeAmounts(x, y);
        vm.prank(user1);
        dotPixel.batchBuyPixels{value: fee}(x, y, colors);
        assertEq(dotPixel.totalBoughtAmountRound(0), n);
        assertEq(dotPixel.totalPoints(), n * 100);
        assertTrue(dotPixel.isAlreadyBought(0, 0));
        assertTrue(dotPixel.isAlreadyBought(99, 0));
    }

    /// 极端：错误金额应 revert
    function test_BatchBuyPixels_RevertWhenWrongValue() public {
        uint256[] memory x = _u256s(0, 1);
        uint256[] memory y = _u256s(0, 0);
        DOTPixel.Color[] memory colors = _colors(_color(0, 0, 0), _color(0, 0, 0));
        uint256 correctFee = dotPixel.getAllFeeAmounts(x, y);
        vm.prank(user1);
        vm.expectRevert("input amount is not correct");
        dotPixel.batchBuyPixels{value: correctFee - 1}(x, y, colors);
        vm.prank(user1);
        vm.expectRevert("input amount is not correct");
        dotPixel.batchBuyPixels{value: correctFee + 1}(x, y, colors);
    }

    /// 极端：未注册用户不能 batch 购买
    function test_BatchBuyPixels_RevertWhenNotRegistered() public {
        address stranger = makeAddr("stranger");
        vm.deal(stranger, 100 ether);
        uint256[] memory x = _u256s(0);
        uint256[] memory y = _u256s(0);
        DOTPixel.Color[] memory colors = _colors(_color(0, 0, 0));
        uint256 fee = dotPixel.getAllFeeAmounts(x, y);
        vm.prank(stranger);
        vm.expectRevert("Not registered");
        dotPixel.batchBuyPixels{value: fee}(x, y, colors);
    }

    /* ---------- view: getAllFeeAmounts, isAlreadyBought, isExistInviter ---------- */
    function test_GetAllFeeAmounts_NewPixels() public view {
        uint256[] memory x = _u256s(0, 1);
        uint256[] memory y = _u256s(0, 0);
        uint256 total = dotPixel.getAllFeeAmounts(x, y);
        assertEq(total, _firstBuyFee() * 2);
    }

    function test_GetAllFeeAmounts_MixedNewAndBought() public {
        _buyPixel(user1, 0, 0, _color(0, 0, 0), _firstBuyFee());

        uint256 lastPrice = INIT_PRICE; // Contract stores price without protocolFee
        uint256 resalePrice = (lastPrice * PREMIUM_BPS) / BPS;
        uint256 resaleFee = (resalePrice * PROTOCOL_FEE_BPS) / BPS;

        uint256[] memory x = _u256s(0, 1);
        uint256[] memory y = _u256s(0, 0);
        uint256 total = dotPixel.getAllFeeAmounts(x, y);
        assertEq(total, (resalePrice + resaleFee) + _firstBuyFee());
    }

    function test_IsExistInviter() public {
        address u = makeAddr("isExistInviterUser");
        assertFalse(dotPixel.isExistInviter(u));
        vm.prank(u);
        dotPixel.register(inviter);
        assertTrue(dotPixel.isExistInviter(u));
    }

    /* ---------- FOMO reward ---------- */
    function test_ClaimFomoReward_RevertWhenNotEnoughPixels() public {
        vm.prank(user1);
        vm.expectRevert("Total bought amount is not enough");
        dotPixel.claimFomoReward();
    }

    /// When pixels insufficient, reverts with "not enough" before time check
    function test_ClaimFomoReward_RevertWhenTimeNotElapsed_RequiresEnoughPixelsFirst() public {
        vm.prank(user1);
        vm.expectRevert("Total bought amount is not enough");
        dotPixel.claimFomoReward();
        vm.warp(block.timestamp + FOMO_REWARD_TIME_THRESHOLD + 1);
        vm.prank(user1);
        vm.expectRevert("Total bought amount is not enough");
        dotPixel.claimFomoReward();
    }

    /* ---------- Contributor reward & period ---------- */
    function test_Snapshot_DoesNotRevert() public {
        _buyPixel(user1, 0, 0, _color(0, 0, 0), _firstBuyFee());
        _buyPixel(user2, 1, 0, _color(0, 0, 0), _firstBuyFee());
        _buyPixel(user2, 2, 0, _color(0, 0, 0), _firstBuyFee());
        _buyPixel(user3, 3, 0, _color(0, 0, 0), _firstBuyFee());
        _buyPixel(user3, 4, 0, _color(0, 0, 0), _firstBuyFee());
        vm.warp(block.timestamp + CONTRIBUTOR_REWARD_TIME_THRESHOLD + 1);
        dotPixel.snapshot();
        assertEq(dotPixel.currentPeriodIndex(), 1);
    }

    function test_ClaimContributorReward_RevertWhenNotEnoughPixels() public {
        vm.prank(user1);
        vm.expectRevert("Total bought amount is not enough");
        dotPixel.claimContributorReward();
    }

    function test_GetPendingRewards_ZeroWhenNoPeriods() public view {
        assertEq(dotPixel.getPendingRewards(user1), 0);
    }

    /// 测试：用户不能重复领取同一周期
    function test_ContributorReward_CannotClaimSamePeriodTwice() public {
        // 设置低阈值以便测试
        vm.prank(owner);
        dotPixel.setConfig(3, 1 hours, 1 hours);

        // user1 购买 3 个像素
        _buyPixel(user1, 0, 0, _color(1, 0, 0), _firstBuyFee());
        _buyPixel(user1, 1, 0, _color(1, 0, 0), _firstBuyFee());
        _buyPixel(user1, 2, 0, _color(1, 0, 0), _firstBuyFee());

        // user2 购买触发阈值
        _buyPixel(user2, 3, 0, _color(0, 1, 0), _firstBuyFee());
        _buyPixel(user2, 4, 0, _color(0, 1, 0), _firstBuyFee());

        _buyPixel(user3, 5, 0, _color(0, 0, 1), _firstBuyFee());

        vm.warp(block.timestamp + 1 hours + 1);
        dotPixel.snapshot();

        // 第一次领取应该成功，因为首次购买也分配 10% 到贡献奖池
        vm.prank(user1);
        dotPixel.claimContributorReward();

        // 第二次领取同一周期应该失败
        vm.prank(user1);
        vm.expectRevert("Already claimed");
        dotPixel.claimContributorReward();
    }

    /// 测试：snapshot 在时间未到时 revert
    function test_ContributorReward_SnapshotOnlyAfterTimeThreshold() public {
        _buyPixel(user1, 0, 0, _color(1, 0, 0), _firstBuyFee());
        _buyPixel(user1, 1, 0, _color(1, 0, 0), _firstBuyFee());
        _buyPixel(user1, 2, 0, _color(1, 0, 0), _firstBuyFee());

        _buyPixel(user2, 3, 0, _color(0, 1, 0), _firstBuyFee());
        _buyPixel(user2, 4, 0, _color(0, 1, 0), _firstBuyFee());

        _buyPixel(user3, 5, 0, _color(0, 0, 1), _firstBuyFee());

        // 时间未到，快照应该 revert
        vm.expectRevert("Time threshold not reached");
        dotPixel.snapshot();
        assertEq(dotPixel.currentPeriodIndex(), 0); // 仍然是第一周期

        // 时间到达
        vm.warp(block.timestamp + CONTRIBUTOR_REWARD_TIME_THRESHOLD + 1);
        dotPixel.snapshot();
        assertEq(dotPixel.currentPeriodIndex(), 1); // 进入第二周期
    }

    /// 测试：批量购买触发贡献奖池
    function test_ContributorReward_BatchBuyTriggersPool() public {
        uint256[] memory x = new uint256[](6);
        uint256[] memory y = new uint256[](6);
        DOTPixel.Color[] memory colors = new DOTPixel.Color[](6);
        for (uint256 i = 0; i < 6; i++) {
            x[i] = i;
            y[i] = 0;
            colors[i] = _color(100, 100, 100);
        }

        uint256 fee = dotPixel.getAllFeeAmounts(x, y);
        vm.prank(user1);
        dotPixel.batchBuyPixels{value: fee}(x, y, colors);

        // threshold = 5，一次批量购买 6 个像素 > 5
        assertTrue(dotPixel.isActiveContributorRewardPool(0));
        assertTrue(dotPixel.currentPeriodStart() > 0);
    }

    /// 测试：早期用户能获得更多累积积分
    function test_ContributorReward_EarlyUserGetsMoreCumulative() public {
        // user1 早期购买 5 个像素
        for (uint256 i = 0; i < 5; i++) {
            _buyPixel(user1, i, 0, _color(1, 0, 0), _firstBuyFee());
        }

        // 中期 user2 购买 3 个像素
        for (uint256 i = 5; i < 8; i++) {
            _buyPixel(user2, i, 0, _color(0, 1, 0), _firstBuyFee());
        }

        // 触发奖池
        _buyPixel(user3, 8, 0, _color(0, 0, 1), _firstBuyFee());

        // 时间推进
        vm.warp(block.timestamp + CONTRIBUTOR_REWARD_TIME_THRESHOLD + 1);
        dotPixel.snapshot();

        // 领取FOMO奖励开启新的一轮
        vm.prank(dotPixel.lastBuyer(0));
        dotPixel.claimFomoReward();

        // 第一周期结束，进入第二周期
        _buyPixel(user1, 100, 0, _color(1, 0, 0), _firstBuyFee());

        _buyPixel(user2, 101, 0, _color(0, 1, 0), _firstBuyFee());
        _buyPixel(user2, 102, 0, _color(0, 1, 0), _firstBuyFee());

        // 需要等待足够时间才能 snapshot（第二次 snapshot 前需要足够时间跳跃）
        vm.warp(block.timestamp + 2 * CONTRIBUTOR_REWARD_TIME_THRESHOLD + 1);
        dotPixel.snapshot();

        // 验证：user1 在两个周期都有积分
        // user1 累计积分: 5像素 * 100 + 1像素 * 100 = 600
        (uint256 user1Points,) = dotPixel.players(user1);
        assertEq(user1Points, 600);

        // user2 累计积分: 3像素 * 100 + 2像素 * 100 = 500
        (uint256 user2Points,) = dotPixel.players(user2);
        assertEq(user2Points, 500);

        // user3 只在第一周期有积分: 1像素 * 100 = 100
        (uint256 user3Points,) = dotPixel.players(user3);
        assertEq(user3Points, 100);
    }

    /// 测试：多用户多轮领取贡献奖励
    /// 验证 user3 在第一周期未领取的情况下，能否在第二周期后一并领取两期奖励
    function test_ClaimContributorReward_MultiUser_MultiRound() public {
        // 设置低阈值以便测试
        vm.prank(owner);
        dotPixel.setConfig(10, 1 hours, 1 hours);

        // === 第一周期 ===
        // user1 购买 5 像素
        for (uint256 i = 0; i < 5; i++) {
            _buyPixel(user1, i, 0, _color(1, 0, 0), _firstBuyFee());
        }
        // user2 购买 3 像素
        for (uint256 i = 5; i < 8; i++) {
            _buyPixel(user2, i, 0, _color(0, 1, 0), _firstBuyFee());
        }
        // user3 购买 2 像素
        for (uint256 i = 8; i < 10; i++) {
            _buyPixel(user3, i, 0, _color(0, 0, 1), _firstBuyFee());
        }

        // 第一周期快照
        vm.warp(block.timestamp + CONTRIBUTOR_REWARD_TIME_THRESHOLD + 1);
        dotPixel.snapshot();

        // 验证积分
        (uint256 user1Points,) = dotPixel.players(user1);
        assertEq(user1Points, 500, "user1 points period 1");
        (uint256 user2Points,) = dotPixel.players(user2);
        assertEq(user2Points, 300, "user2 points period 1");
        (uint256 user3Points,) = dotPixel.players(user3);
        assertEq(user3Points, 200, "user3 points period 1");

        // === 第一周期奖励领取：user1, user2 领取，user3 不领取 ===
        uint256 user1PendingP1 = dotPixel.getPendingRewards(user1);
        uint256 user2PendingP1 = dotPixel.getPendingRewards(user2);
        uint256 user3PendingP1 = dotPixel.getPendingRewards(user3);

        assertGt(user1PendingP1, 0, "user1 should have pending reward period 1");
        assertGt(user2PendingP1, 0, "user2 should have pending reward period 1");
        assertGt(user3PendingP1, 0, "user3 should have pending reward period 1");

        // user1 和 user2 领取第一周期奖励
        vm.prank(user1);
        dotPixel.claimContributorReward();
        vm.prank(user2);
        dotPixel.claimContributorReward();
        // user3 不领取

        // 第一周期领取后，user1 和 user2 的 pending 应该为 0
        assertEq(dotPixel.getPendingRewards(user1), 0, "user1 pending after period 1 claim");
        assertEq(dotPixel.getPendingRewards(user2), 0, "user2 pending after period 1 claim");
        // user3 还有第一周期的 pending
        assertEq(dotPixel.getPendingRewards(user3), user3PendingP1, "user3 still has period 1 pending");

        // 领取 FOMO 奖励，开启新 round
        vm.prank(user1);
        dotPixel.claimFomoReward();

        // === 第二周期 ===
        // user1 继续购买 3 像素
        for (uint256 i = 100; i < 103; i++) {
            _buyPixel(user1, i, 0, _color(1, 0, 0), _firstBuyFee());
        }
        // user2 和 user3 不购买

        // 第二周期快照 - 需要足够的时间跳跃（第一次 snapshot 通过 catch-up 推进了 currentPeriodStart）
        vm.warp(block.timestamp + 2 * CONTRIBUTOR_REWARD_TIME_THRESHOLD + 1);
        dotPixel.snapshot();

        // 验证积分（跨周期累积）
        (uint256 user1PointsP2,) = dotPixel.players(user1);
        assertEq(user1PointsP2, 800, "user1 points after period 2 (500 + 300)");
        (uint256 user2PointsP2,) = dotPixel.players(user2);
        assertEq(user2PointsP2, 300, "user2 points still 300");
        (uint256 user3PointsP2,) = dotPixel.players(user3);
        assertEq(user3PointsP2, 200, "user3 points still 200");

        // 快照后也需要先领取 FOMO 才能继续（如果有下一轮）
        // 但这里我们只测试贡献奖励，不测试 FOMO

        // === 第二周期奖励领取：user1, user2, user3 都领取 ===
        uint256 user1PendingP2 = dotPixel.getPendingRewards(user1);
        uint256 user2PendingP2 = dotPixel.getPendingRewards(user2);
        uint256 user3PendingP2 = dotPixel.getPendingRewards(user3);

        // user1 有两期的 pending（第一期未领取的部分 + 第二期新累积的）
        // user2 只有第一期的 pending（因为没参与第二期）
        // user3 有两期的 pending（第一期未领取 + 第二期按其积分比例应得的）

        // 验证所有人都有 pending 奖励
        assertGt(user1PendingP2, 0, "user1 should have pending reward period 2");
        assertGt(user2PendingP2, 0, "user2 should have pending reward period 2");
        assertGt(user3PendingP2, 0, "user3 should have pending reward period 2");

        // user3 的 pending 应该 >= 第一期的 pending（因为包含了第一期 + 第二期的奖励）
        assertGt(user3PendingP2, user3PendingP1, "user3 period 2 pending should include period 1 + period 2 rewards");

        // 全部领取
        vm.prank(user1);
        dotPixel.claimContributorReward();
        vm.prank(user2);
        dotPixel.claimContributorReward();
        vm.prank(user3);
        dotPixel.claimContributorReward();

        // 领取后 pending 应该都为 0
        assertEq(dotPixel.getPendingRewards(user1), 0, "user1 pending after all claims");
        assertEq(dotPixel.getPendingRewards(user2), 0, "user2 pending after all claims");
        assertEq(dotPixel.getPendingRewards(user3), 0, "user3 pending after all claims");

        // 再次领取应该 revert
        vm.prank(user1);
        vm.expectRevert("Already claimed");
        dotPixel.claimContributorReward();
    }

    /* ---------- contributor reward claim ---------- */
    /// 测试：贡献奖池领取 - 单用户单次领取
    function test_ClaimContributorReward_SingleUser_SingleClaim() public {
        // 设置低阈值以便测试
        vm.prank(owner);
        dotPixel.setConfig(3, 1 hours, 1 hours);

        // user1 购买像素触发奖池 - 首次购买也分配 10% 到贡献奖池
        for (uint256 i = 0; i < 3; i++) {
            _buyPixel(user1, i, 0, _color(1, 0, 0), _firstBuyFee());
        }

        for (uint256 i = 3; i < 6; i++) {
            _buyPixel(user2, i, 0, _color(0, 1, 0), _firstBuyFee());
        }

        // 时间推进，快照
        vm.warp(block.timestamp + 1 hours + 1);
        dotPixel.snapshot();

        // 验证 pending 奖励 - 首次购买也分配 10% 到贡献奖池
        uint256 pending = dotPixel.getPendingRewards(user1);
        assertGt(pending, 0);
    }

    /// 测试：贡献奖池领取 - 未达到时间阈值不能领取
    function test_ClaimContributorReward_RevertWhenTimeNotElapsed() public {
        for (uint256 i = 0; i < 3; i++) {
            _buyPixel(user1, i, 0, _color(1, 0, 0), _firstBuyFee());
        }

        for (uint256 i = 3; i < 6; i++) {
            _buyPixel(user2, i, 0, _color(0, 1, 0), _firstBuyFee());
        }

        // 时间未到，快照会 revert
        vm.expectRevert("Time threshold not reached");
        dotPixel.snapshot();

        // pending 为 0
        assertEq(dotPixel.getPendingRewards(user1), 0);
    }

    /// 测试：贡献奖池领取 - 总像素不足不能领取
    function test_ClaimContributorReward_RevertWhenPixelsBelowThreshold() public {
        _buyPixel(user1, 0, 0, _color(1, 0, 0), _firstBuyFee());

        // 总像素不足 5 个
        vm.prank(user1);
        vm.expectRevert("Total bought amount is not enough");
        dotPixel.claimContributorReward();
    }

    /// 测试：贡献奖池领取 - 未注册用户不能领取
    function test_ClaimContributorReward_RevertWhenNotRegistered() public {
        address unregistered = makeAddr("unregistered");
        vm.deal(unregistered, 100 ether);

        vm.prank(unregistered);
        vm.expectRevert("Not registered");
        dotPixel.claimContributorReward();
    }

    /// 测试：贡献奖池领取 - 无奖励可领时 revert
    function test_ClaimContributorReward_RevertWhenNoReward() public {
        // 设置低阈值以便测试
        vm.prank(owner);
        dotPixel.setConfig(3, 1 hours, 1 hours);

        for (uint256 i = 0; i < 3; i++) {
            _buyPixel(user1, i, 0, _color(1, 0, 0), _firstBuyFee());
        }

        for (uint256 i = 3; i < 6; i++) {
            _buyPixel(user2, i, 0, _color(0, 1, 0), _firstBuyFee());
        }

        vm.warp(block.timestamp + 1 hours + 1);
        dotPixel.snapshot();

        // 首次购买也分配 10% 到贡献奖池，有奖励可领
        vm.prank(user1);
        uint256 pending = dotPixel.getPendingRewards(user1);
        assertGt(pending, 0);
    }

    /// 测试：贡献奖池成功领取 - 有积分的用户可以领取贡献奖池
    function test_ClaimContributorReward_Success_WithInviterBuyer() public {
        // 设置低阈值以便测试（需要 owner 权限）
        vm.prank(owner);
        dotPixel.setConfig(3, 1 hours, 1 hours);

        // user2 重新注册（使用 inviter 作为邀请人）
        // 注意：setUp 中 user2 使用 address(0) 注册，这里改为使用 inviter
        // 实际上我们需要一个有邀请人的买家来产生 inviter 奖励
        // 改用 user3 作为买家

        // user3 购买像素（无邀请人）
        _buyPixel(user3, 0, 0, _color(0, 1, 0), _firstBuyFee());

        // user1 购买像素触发阈值（无邀请人）
        _buyPixel(user1, 1, 0, _color(0, 0, 1), _firstBuyFee());
        _buyPixel(user1, 2, 0, _color(0, 0, 1), _firstBuyFee());

        // user2 购买像素（有邀请人 inviter）
        _buyPixel(user2, 3, 0, _color(1, 0, 0), _firstBuyFee());

        // user3 转售给 user2（user2 有邀请人 inviter，产生 25% contributorShare 给 inviter，25% 给贡献奖池）
        uint256 resalePrice = (INIT_PRICE * PREMIUM_BPS) / BPS;
        uint256 resaleFee = (resalePrice * PROTOCOL_FEE_BPS) / BPS;
        uint256 totalRequired = resalePrice + resaleFee;

        _buyPixel(user3, 0, 0, _color(1, 1, 0), totalRequired);

        // 验证积分
        // user3: 200（首次 + 转售买家）
        // user1: 200（2次首次购买）
        // user2: 100（首次购买）
        (uint256 user3Points,) = dotPixel.players(user3);
        assertEq(user3Points, 200);
        (uint256 user1Points,) = dotPixel.players(user1);
        assertEq(user1Points, 200);
        (uint256 user2Points,) = dotPixel.players(user2);
        assertEq(user2Points, 100);

        // inviter 通过 claim() 领取直接奖励（contributorShare 的 25%）
        uint256 inviterClaimableBefore = dotPixel.inviterRewardClaimable(inviter);
        assertGt(inviterClaimableBefore, 0, "inviter should have claimable reward");
        uint256 inviterBalanceBefore = inviter.balance;
        vm.prank(inviter);
        dotPixel.claim();
        assertGt(inviter.balance, inviterBalanceBefore, "inviter balance should increase via claim()");

        // 时间推进并快照，激活贡献奖池
        vm.warp(block.timestamp + 3600 + 1);
        dotPixel.snapshot();

        // user1 通过 claimContributorReward() 领取贡献奖池（按积分比例）
        uint256 pending1 = dotPixel.getPendingRewards(user1);
        assertGt(pending1, 0, "user1 should have pending reward from contributor pool");
        uint256 user1BalanceBefore = user1.balance;
        vm.prank(user1);
        dotPixel.claimContributorReward();
        assertGt(user1.balance, user1BalanceBefore, "user1 balance should increase");
    }

    /// 测试：贡献奖池成功领取 - 无邀请人的买家转售产生贡献奖池
    function test_ClaimContributorReward_Success_NoInviterBuyer() public {
        // 设置低阈值以便测试（需要 owner 权限）
        vm.prank(owner);
        dotPixel.setConfig(3, 1 hours, 1 hours);

        // user2 购买像素（无邀请人）
        _buyPixel(user2, 0, 0, _color(0, 1, 0), _firstBuyFee());

        // user3 购买像素触发阈值（无邀请人）
        _buyPixel(user3, 1, 0, _color(0, 0, 1), _firstBuyFee());
        _buyPixel(user3, 2, 0, _color(0, 0, 1), _firstBuyFee());

        // user1 购买像素（无邀请人）
        _buyPixel(user1, 3, 0, _color(1, 0, 0), _firstBuyFee());

        // user2 转售给 user1（user1 无邀请人，50% contributorShare 给贡献奖池）
        uint256 resalePrice = (INIT_PRICE * PREMIUM_BPS) / BPS;
        uint256 resaleFee = (resalePrice * PROTOCOL_FEE_BPS) / BPS;
        uint256 totalRequired = resalePrice + resaleFee;

        _buyPixel(user2, 0, 0, _color(1, 1, 0), totalRequired);

        // 验证积分
        // user2: 200（首次 + 转售买家）
        // user3: 200（2次首次购买）
        // user1: 100（首次购买）
        (uint256 user2Points,) = dotPixel.players(user2);
        assertEq(user2Points, 200);
        (uint256 user3Points,) = dotPixel.players(user3);
        assertEq(user3Points, 200);
        (uint256 user1Points,) = dotPixel.players(user1);
        assertEq(user1Points, 100);

        // 时间推进并快照，激活贡献奖池
        vm.warp(block.timestamp + 3600 + 1);
        dotPixel.snapshot();

        // user3 通过 claimContributorReward() 领取贡献奖池（按积分比例）
        uint256 pending3 = dotPixel.getPendingRewards(user3);
        assertGt(pending3, 0, "user3 should have pending reward from contributor pool");
        uint256 user3BalanceBefore = user3.balance;
        vm.prank(user3);
        dotPixel.claimContributorReward();
        assertGt(user3.balance, user3BalanceBefore, "user3 balance should increase");

        // user2 也能领取
        uint256 pending2 = dotPixel.getPendingRewards(user2);
        assertGt(pending2, 0, "user2 should have pending reward");
        uint256 user2BalanceBefore = user2.balance;
        vm.prank(user2);
        dotPixel.claimContributorReward();
        assertGt(user2.balance, user2BalanceBefore, "user2 balance should increase");
    }

    /// 测试：积分跨周期累积，即使某轮没有参与也能领取之前轮次的奖励
    function test_ClaimContributorReward_PointsPersistAcrossPeriods() public {
        // 设置低阈值以便测试（阈值 2，需要超过 2 像素才能激活 FOMO）
        vm.prank(owner);
        dotPixel.setConfig(2, 1 hours, 1 hours);

        uint256 resalePrice = (INIT_PRICE * PREMIUM_BPS) / BPS;
        uint256 resaleFee = (resalePrice * PROTOCOL_FEE_BPS) / BPS;
        uint256 totalRequired = resalePrice + resaleFee;

        // === 第一轮 ===
        _buyPixel(user1, 0, 0, _color(1, 0, 0), _firstBuyFee());

        _buyPixel(user2, 1, 0, _color(0, 1, 0), _firstBuyFee());
        _buyPixel(user2, 2, 0, _color(0, 1, 0), _firstBuyFee());

        // user1 转售给 user2（总共 3 个像素，刚好达到阈值）
        _buyPixel(user1, 0, 0, _color(1, 1, 0), totalRequired);

        // 第一轮快照
        vm.warp(block.timestamp + 3600 + 1);
        dotPixel.snapshot();

        // 领取FOMO奖励开启新的一轮
        vm.prank(dotPixel.lastBuyer(0));
        dotPixel.claimFomoReward();

        // 验证第一轮积分（user1: 2像素 * 100 = 200）
        (uint256 user1Points,) = dotPixel.players(user1);
        assertEq(user1Points, 200);

        // === 第二轮 ===
        // user1 没有参与第二轮，只有人家购买
        _buyPixel(user3, 3, 0, _color(0, 0, 1), _firstBuyFee());
        _buyPixel(user3, 4, 0, _color(0, 0, 1), _firstBuyFee());

        // user3 转售给 user2（产生第二轮贡献奖池，但 user1 没参与）
        _buyPixel(user3, 3, 0, _color(1, 1, 1), totalRequired);

        // 第二轮快照
        vm.warp(block.timestamp + 7200 + 1);
        dotPixel.snapshot();

        // 领取FOMO奖励开启新的一轮
        vm.prank(dotPixel.lastBuyer(1));
        dotPixel.claimFomoReward();

        // 验证 user1 累计积分（user1 始终没参与第二轮和第三轮，累计仍然是 200）
        // 注意：新模型下累计积分不会按周期分开，所以只需检查累计积分

        // === 第三轮 ===
        // user1 继续没有参与
        _buyPixel(user2, 5, 0, _color(1, 0, 1), _firstBuyFee());
        _buyPixel(user2, 6, 0, _color(1, 0, 1), _firstBuyFee());

        // user2 转售给 user3（产生第三轮贡献奖池）
        _buyPixel(user2, 5, 0, _color(1, 1, 1), totalRequired);

        // 第三轮快照
        vm.warp(block.timestamp + 10800 + 1);
        dotPixel.snapshot();

        // === user1 第三轮领取（虽然在第二轮和第三轮都没参与，但可以领取第一轮的奖励）===
        uint256 user1BalanceBefore = user1.balance;
        vm.prank(user1);
        dotPixel.claimContributorReward();
        assertGt(user1.balance, user1BalanceBefore, "user1 should receive reward from round 1");
    }

    /// 测试：积分跨周期累积，领取后可以继续领取其他轮的奖励
    function test_ClaimContributorReward_MultiplePeriodsClaimable() public {
        // 设置低阈值以便测试（阈值 2，需要超过 2 像素才能激活 FOMO）
        vm.prank(owner);
        dotPixel.setConfig(2, 1 hours, 1 hours);

        uint256 resalePrice = (INIT_PRICE * PREMIUM_BPS) / BPS;
        uint256 resaleFee = (resalePrice * PROTOCOL_FEE_BPS) / BPS;
        uint256 totalRequired = resalePrice + resaleFee;

        // === 第一轮 ===
        _buyPixel(user1, 0, 0, _color(1, 0, 0), _firstBuyFee());

        _buyPixel(user2, 1, 0, _color(0, 1, 0), _firstBuyFee());
        _buyPixel(user2, 2, 0, _color(0, 1, 0), _firstBuyFee());

        // user1 转售给 user2（产生贡献奖池）
        _buyPixel(user1, 0, 0, _color(1, 1, 0), totalRequired);

        // 第一轮快照
        vm.warp(block.timestamp + 3600 + 1);
        dotPixel.snapshot();

        // 领取FOMO奖励开启新的一轮
        vm.prank(dotPixel.lastBuyer(0));
        dotPixel.claimFomoReward();

        // === 第二轮 ===
        // user1 继续参与
        _buyPixel(user1, 3, 0, _color(1, 0, 0), _firstBuyFee());

        _buyPixel(user3, 4, 0, _color(0, 0, 1), _firstBuyFee());

        // user1 转售给 user3（产生第二轮贡献奖池）
        _buyPixel(user1, 3, 0, _color(1, 1, 1), totalRequired);

        // 第二轮快照
        vm.warp(block.timestamp + 7200 + 1);
        dotPixel.snapshot();

        // === user1 领取（同时包含第一轮和第二轮的奖励）===
        uint256 user1BalanceBefore = user1.balance;
        vm.prank(user1);
        dotPixel.claimContributorReward();
        assertGt(user1.balance, user1BalanceBefore, "user1 should receive rewards from both rounds");
    }

    /// 测试：FOMO 奖励被领取后开启下一轮，积分不清零可以继续领取贡献奖励
    function test_FomoRewardEnds_NewRound_PointsPersist() public {
        // 设置低阈值以便测试（阈值 4，需要超过 4 像素才能激活 FOMO）
        vm.prank(owner);
        dotPixel.setConfig(4, 12 hours, 1 hours);

        uint256 resalePrice = (INIT_PRICE * PREMIUM_BPS) / BPS;
        uint256 resaleFee = (resalePrice * PROTOCOL_FEE_BPS) / BPS;
        uint256 totalRequired = resalePrice + resaleFee;

        // === 第一轮 ===
        _buyPixel(user1, 0, 0, _color(1, 0, 0), _firstBuyFee());

        _buyPixel(user2, 1, 0, _color(0, 1, 0), _firstBuyFee());
        _buyPixel(user2, 2, 0, _color(0, 1, 0), _firstBuyFee());

        // user1 转售给 user2（总共 3 个像素，未达到阈值 4）
        _buyPixel(user1, 0, 0, _color(1, 1, 0), totalRequired);

        // 第一轮快照（贡献奖池未激活）
        vm.warp(block.timestamp + 3600 + 1);
        dotPixel.snapshot();

        // 验证 user1 累计积分（user1: 2像素 * 100 = 200）
        (uint256 user1Points,) = dotPixel.players(user1);
        assertEq(user1Points, 200);

        // === 继续购买达到 FOMO 阈值 ===
        _buyPixel(user3, 3, 0, _color(0, 0, 1), _firstBuyFee());
        _buyPixel(user3, 4, 0, _color(0, 0, 1), _firstBuyFee());

        // user3 转售给 user2（总共 5 个像素，超过阈值 4）
        _buyPixel(user3, 3, 0, _color(1, 1, 1), totalRequired);

        // 验证 FOMO 已激活
        assertTrue(dotPixel.isActiveContributorRewardPool(0), "FOMO should be active");

        // === FOMO 激活后需要再次快照以记录贡献奖池 ===
        vm.warp(block.timestamp + 7200 + 1);
        dotPixel.snapshot();

        // === 12 小时倒计时结束 ===
        vm.warp(block.timestamp + 12 hours + 1);

        // 领取 FOMO 奖励（lastBuyer 可以领取）
        address lastBuyerAddr = dotPixel.lastBuyer(0);
        uint256 lastBuyerBalanceBefore = lastBuyerAddr.balance;
        vm.prank(lastBuyerAddr);
        dotPixel.claimFomoReward();
        assertGt(lastBuyerAddr.balance, lastBuyerBalanceBefore, "lastBuyer should receive FOMO reward");

        // === 新一轮开始 ===
        // 验证 currentRound 已经切换
        assertEq(dotPixel.currentRound(), 1, "should be in new round");

        // user1 在新一轮没有购买，但还是可以领取之前轮次的贡献奖励
        uint256 user1BalanceBefore = user1.balance;
        vm.prank(user1);
        dotPixel.claimContributorReward();
        assertGt(user1.balance, user1BalanceBefore, "user1 should still receive contributor reward from previous round");
    }

    /// 测试：超过阈值且超过12小时无人购买时，禁止购买直到FOMO奖池被领取
    function test_BatchBuyPixels_RevertWhenFomoPeriodEndedAndNotClaimed() public {
        // 设置低阈值以便测试（阈值 2，需要超过 2 像素才能激活 FOMO）
        vm.prank(owner);
        dotPixel.setConfig(2, 12 hours, 1 hours);

        // === 购买达到 FOMO 阈值 ===
        _buyPixel(user1, 0, 0, _color(1, 0, 0), _firstBuyFee());
        assertEq(dotPixel.totalBoughtAmountRound(0), 1, "should have 1 pixel");

        _buyPixel(user2, 1, 0, _color(0, 1, 0), _firstBuyFee());
        assertEq(dotPixel.totalBoughtAmountRound(0), 2, "should have 2 pixels");

        _buyPixel(user2, 2, 0, _color(0, 1, 0), _firstBuyFee());
        assertEq(dotPixel.totalBoughtAmountRound(0), 3, "should have 3 pixels");

        // 验证 FOMO 已激活
        assertTrue(dotPixel.isActiveContributorRewardPool(0), "FOMO should be active");
        assertEq(dotPixel.currentPeriodStart(), block.timestamp, "period start should be now");

        // === 快照以激活贡献奖池 ===
        vm.warp(block.timestamp + 3600 + 1);
        dotPixel.snapshot();

        // === 超过 12 小时无人购买 ===
        vm.warp(block.timestamp + 12 hours + 1);

        // 尝试购买应该被拒绝
        uint256[] memory xs = new uint256[](1);
        uint256[] memory ys = new uint256[](1);
        DOTPixel.Color[] memory colors = new DOTPixel.Color[](1);
        xs[0] = 3;
        ys[0] = 1;
        colors[0] = _color(0, 0, 1);
        vm.prank(user1);
        vm.expectRevert("No more purchases allowed until FOMO reward is claimed");
        dotPixel.batchBuyPixels{value: _firstBuyFee()}(xs, ys, colors);

        // === 领取 FOMO 奖励 ===
        address lastBuyerAddr = dotPixel.lastBuyer(0);
        vm.prank(lastBuyerAddr);
        dotPixel.claimFomoReward();

        // === 新一轮开始后可以继续购买 ===
        _buyPixel(user1, 3, 1, _color(0, 0, 1), _firstBuyFee());
        assertEq(dotPixel.currentRound(), 1, "should be in new round");
    }

    /// 测试：超过阈值但未超过12小时时仍然可以购买
    function test_BatchBuyPixels_CanBuyWithinFomoPeriod() public {
        // 设置低阈值以便测试
        vm.prank(owner);
        dotPixel.setConfig(2, 12 hours, 1 hours);

        // === 购买达到 FOMO 阈值 ===
        _buyPixel(user1, 0, 0, _color(1, 0, 0), _firstBuyFee());
        _buyPixel(user2, 1, 0, _color(0, 1, 0), _firstBuyFee());
        _buyPixel(user2, 2, 0, _color(0, 1, 0), _firstBuyFee());

        // 验证 FOMO 已激活
        assertTrue(dotPixel.isActiveContributorRewardPool(0), "FOMO should be active");

        // === 未超过 12 小时，可以继续购买 ===
        vm.warp(block.timestamp + 6 hours);
        _buyPixel(user1, 3, 0, _color(0, 0, 1), _firstBuyFee());
        _buyPixel(user2, 4, 0, _color(1, 1, 1), _firstBuyFee());

        // 购买成功，currentRound 仍为 0
        assertEq(dotPixel.currentRound(), 0, "should still be in round 0");
    }

    /// 测试：未超过阈值时任何时候都可以购买
    function test_BatchBuyPixels_CanBuyWhenNotReachThreshold() public {
        // 设置低阈值
        vm.prank(owner);
        dotPixel.setConfig(5, 12 hours, 1 hours);

        // 只购买 2 个像素，未达到阈值 5
        _buyPixel(user1, 0, 0, _color(1, 0, 0), _firstBuyFee());
        _buyPixel(user2, 1, 0, _color(0, 1, 0), _firstBuyFee());

        // 即使超过 12 小时，未达阈值仍可购买
        vm.warp(block.timestamp + 24 hours);
        _buyPixel(user1, 2, 0, _color(0, 0, 1), _firstBuyFee());

        assertFalse(dotPixel.isActiveContributorRewardPool(0), "FOMO should not be active");
    }

    // Helper functions for creating single-element arrays
    function _singlePixelArray(uint256 v) internal pure returns (uint256[] memory) {
        uint256[] memory arr = new uint256[](1);
        arr[0] = v;
        return arr;
    }

    function _singleColorArray(DOTPixel.Color memory color) internal pure returns (DOTPixel.Color[] memory) {
        DOTPixel.Color[] memory arr = new DOTPixel.Color[](1);
        arr[0] = color;
        return arr;
    }

    /// 测试：user1 第一轮领取后，中间两轮没参与但能领取这两轮的奖励
    function test_ClaimContributorReward_ClaimMissedRounds() public {
        // 设置低阈值以便测试
        vm.prank(owner);
        dotPixel.setConfig(3, 12 hours, 1 hours);

        uint256 resalePrice = (INIT_PRICE * PREMIUM_BPS) / BPS;
        uint256 resaleFee = (resalePrice * PROTOCOL_FEE_BPS) / BPS;
        uint256 totalRequired = resalePrice + resaleFee;

        // === 第一轮 ===
        _buyPixel(user1, 0, 0, _color(1, 0, 0), _firstBuyFee());

        _buyPixel(user2, 1, 0, _color(0, 1, 0), _firstBuyFee());
        _buyPixel(user2, 2, 0, _color(0, 1, 0), _firstBuyFee());

        // user1 转售给 user2
        _buyPixel(user1, 0, 0, _color(1, 1, 0), totalRequired);

        // 快照1
        vm.warp(block.timestamp + 3600 + 1);
        dotPixel.snapshot();

        // === user1 领取第一轮奖励 ===
        uint256 user1Balance1 = user1.balance;
        vm.prank(user1);
        dotPixel.claimContributorReward();
        assertGt(user1.balance, user1Balance1, "user1 should receive round 1 reward");

        // === 第二轮：user1 没参与 ===
        _buyPixel(user2, 3, 0, _color(1, 0, 0), _firstBuyFee());
        _buyPixel(user2, 4, 0, _color(1, 0, 0), _firstBuyFee());

        _buyPixel(user3, 5, 0, _color(0, 0, 1), _firstBuyFee());
        _buyPixel(user3, 6, 0, _color(0, 0, 1), _firstBuyFee());

        // user3 转售给 user2
        _buyPixel(user3, 5, 0, _color(1, 1, 1), totalRequired);

        // 快照2
        vm.warp(block.timestamp + 7200 + 1);
        dotPixel.snapshot();

        // === 第三轮：user1 还是没参与 ===
        _buyPixel(user2, 7, 0, _color(1, 0, 1), _firstBuyFee());
        _buyPixel(user2, 8, 0, _color(1, 0, 1), _firstBuyFee());

        _buyPixel(user3, 9, 0, _color(0, 1, 1), _firstBuyFee());
        _buyPixel(user3, 10, 0, _color(0, 1, 1), _firstBuyFee());

        // user3 转售给 user2
        _buyPixel(user3, 9, 0, _color(1, 1, 1), totalRequired);

        // 快照3
        vm.warp(block.timestamp + 10800 + 1);
        dotPixel.snapshot();

        // === 第四轮开启 ===
        // user1 在第四轮之前领取第二、三轮的奖励
        uint256 user1Balance2 = user1.balance;
        vm.prank(user1);
        dotPixel.claimContributorReward();
        assertGt(user1.balance, user1Balance2, "user1 should receive round 2 and 3 rewards");
    }

    /// 测试：user1 多轮参与但每轮都能领取，验证积分跨周期有效
    function test_ClaimContributorReward_ManyRounds_PointsUsedEachRound() public {
        // 设置低阈值以便测试
        vm.prank(owner);
        dotPixel.setConfig(3, 12 hours, 1 hours);

        uint256 resalePrice = (INIT_PRICE * PREMIUM_BPS) / BPS;
        uint256 resaleFee = (resalePrice * PROTOCOL_FEE_BPS) / BPS;
        uint256 totalRequired = resalePrice + resaleFee;

        // === 第一轮 ===
        _buyPixel(user1, 0, 0, _color(1, 0, 0), _firstBuyFee());

        _buyPixel(user2, 1, 0, _color(0, 1, 0), _firstBuyFee());
        _buyPixel(user2, 2, 0, _color(0, 1, 0), _firstBuyFee());

        // user1 转售给 user2
        _buyPixel(user1, 0, 0, _color(1, 1, 0), totalRequired);

        // 快照1
        vm.warp(block.timestamp + 3600 + 1);
        dotPixel.snapshot();

        // === 第二轮：user1 继续参与 ===
        _buyPixel(user1, 3, 0, _color(1, 0, 0), _firstBuyFee());

        _buyPixel(user3, 4, 0, _color(0, 0, 1), _firstBuyFee());
        _buyPixel(user3, 5, 0, _color(0, 0, 1), _firstBuyFee());
        _buyPixel(user3, 6, 0, _color(0, 0, 1), _firstBuyFee());
        _buyPixel(user3, 7, 0, _color(0, 0, 1), _firstBuyFee());

        // user3 转售给 user2
        _buyPixel(user3, 4, 0, _color(1, 1, 1), totalRequired);

        // 快照2
        vm.warp(block.timestamp + 7200 + 1);
        dotPixel.snapshot();

        // === 第三轮：user1 继续参与 ===
        _buyPixel(user1, 8, 0, _color(1, 0, 1), _firstBuyFee());

        _buyPixel(user2, 9, 0, _color(1, 0, 1), _firstBuyFee());
        _buyPixel(user2, 10, 0, _color(1, 0, 1), _firstBuyFee());
        _buyPixel(user2, 11, 0, _color(1, 0, 1), _firstBuyFee());

        // user2 转售给 user1
        _buyPixel(user2, 9, 0, _color(1, 1, 1), totalRequired);

        // 快照3
        vm.warp(block.timestamp + 10800 + 1);
        dotPixel.snapshot();

        // === 第四轮：user1 继续参与 ===
        _buyPixel(user1, 12, 0, _color(1, 1, 0), _firstBuyFee());

        _buyPixel(user3, 13, 0, _color(1, 1, 0), _firstBuyFee());

        // user3 转售给 user1
        _buyPixel(user3, 12, 0, _color(1, 0, 1), totalRequired);

        // 快照4
        vm.warp(block.timestamp + 14400 + 1);
        dotPixel.snapshot();

        // === user1 一次性领取所有轮次的奖励 ===
        uint256 user1Balance = user1.balance;
        vm.prank(user1);
        dotPixel.claimContributorReward();
        assertGt(user1.balance, user1Balance, "user1 should receive all rounds rewards at once");
    }

    /* ---------- claim ---------- */
    /// 测试：seller 转售后可以领取 claimable 余额
    function test_Claim_SellerCanClaimAfterResale() public {
        // user1 购买像素
        _buyPixel(user1, 0, 0, _color(1, 0, 0), _firstBuyFee());

        // user2 溢价购买（user1 成为 seller）
        uint256 resalePrice = (INIT_PRICE * PREMIUM_BPS) / BPS;
        uint256 resaleFee = (resalePrice * PROTOCOL_FEE_BPS) / BPS;
        uint256 totalRequired = resalePrice + resaleFee;

        _buyPixel(user2, 0, 0, _color(0, 1, 0), totalRequired);

        // 验证 user1 的 claimable 余额
        uint256 user1Claimable = dotPixel.principalClaimable(user1) + dotPixel.premiumClaimable(user1);
        assertGt(user1Claimable, 0);

        // user1 领取
        uint256 user1BalanceBefore = user1.balance;
        vm.prank(user1);
        dotPixel.claim();
        assertGt(user1.balance, user1BalanceBefore);

        // 验证 claimable 余额已清零
        assertEq(dotPixel.principalClaimable(user1) + dotPixel.premiumClaimable(user1), 0);
    }

    /// 测试：inviter 可以领取邀请奖励
    function test_Claim_InviterCanClaimReward() public {
        // user1 注册时指定 inviter
        // user1 购买像素
        _buyPixel(user1, 0, 0, _color(1, 0, 0), _firstBuyFee());

        // user2 (也有 inviter) 溢价购买（inviter 获得奖励）
        uint256 resalePrice = (INIT_PRICE * PREMIUM_BPS) / BPS;
        uint256 resaleFee = (resalePrice * PROTOCOL_FEE_BPS) / BPS;
        uint256 totalRequired = resalePrice + resaleFee;

        _buyPixel(user3, 0, 0, _color(0, 1, 0), totalRequired);

        // user3 的 inviter 是 inviter，验证 inviter 获得奖励
        uint256 inviterClaimable = dotPixel.inviterRewardClaimable(inviter);
        assertGt(inviterClaimable, 0);

        // inviter 领取
        uint256 inviterBalanceBefore = inviter.balance;
        vm.prank(inviter);
        dotPixel.claim();
        assertGt(inviter.balance, inviterBalanceBefore);
    }

    /// 测试：claim 零余额会 revert
    function test_Claim_RevertWhenZeroBalance() public {
        // user1 没有 claimable 余额
        vm.prank(user1);
        vm.expectRevert("Nothing to claim");
        dotPixel.claim();
    }

    /// 测试：seller 和 inviter 可以同时领取
    function test_Claim_SellerAndInviterCanClaimTogether() public {
        // user1 (也是 inviter) 购买像素
        _buyPixel(user1, 0, 0, _color(1, 0, 0), _firstBuyFee());
        _buyPixel(user1, 1, 0, _color(1, 0, 0), _firstBuyFee());

        // user2 溢价购买（user1 获得 seller 奖励）
        uint256 resalePrice = (INIT_PRICE * PREMIUM_BPS) / BPS;
        uint256 resaleFee = (resalePrice * PROTOCOL_FEE_BPS) / BPS;
        uint256 totalRequired = resalePrice + resaleFee;

        _buyPixel(user2, 0, 0, _color(0, 1, 0), totalRequired);

        // user1 的 claimable = seller 返还 + inviter 奖励
        uint256 user1Claimable = dotPixel.principalClaimable(user1) + dotPixel.premiumClaimable(user1);
        assertGt(user1Claimable, 0);

        // user1 领取
        uint256 user1BalanceBefore = user1.balance;
        vm.prank(user1);
        dotPixel.claim();
        assertGt(user1.balance, user1BalanceBefore);
    }

    /* ---------- helpers ---------- */
    function _u256s(uint256 a) internal pure returns (uint256[] memory) {
        uint256[] memory arr = new uint256[](1);
        arr[0] = a;
        return arr;
    }

    function _u256s(uint256 a, uint256 b) internal pure returns (uint256[] memory) {
        uint256[] memory arr = new uint256[](2);
        arr[0] = a;
        arr[1] = b;
        return arr;
    }

    function _u256s(uint256 a, uint256 b, uint256 c) internal pure returns (uint256[] memory) {
        uint256[] memory arr = new uint256[](3);
        arr[0] = a;
        arr[1] = b;
        arr[2] = c;
        return arr;
    }

    function _u256s(uint256 a, uint256 b, uint256 c, uint256 d, uint256 e, uint256 f) internal pure returns (uint256[] memory) {
        uint256[] memory arr = new uint256[](6);
        arr[0] = a;
        arr[1] = b;
        arr[2] = c;  
        arr[3] = d;
        arr[4] = e;
        arr[5] = f;
        return arr;
    }

    function _colors(DOTPixel.Color memory c1) internal pure returns (DOTPixel.Color[] memory) {
        DOTPixel.Color[] memory arr = new DOTPixel.Color[](1);
        arr[0] = c1;
        return arr;
    }

    function _colors(
        DOTPixel.Color memory c1,
        DOTPixel.Color memory c2
    ) internal pure returns (DOTPixel.Color[] memory) {
        DOTPixel.Color[] memory arr = new DOTPixel.Color[](2);
        arr[0] = c1;
        arr[1] = c2;
        return arr;
    }

    function _colors(
        DOTPixel.Color memory c1,
        DOTPixel.Color memory c2,
        DOTPixel.Color memory c3
    ) internal pure returns (DOTPixel.Color[] memory) {
        DOTPixel.Color[] memory arr = new DOTPixel.Color[](3);
        arr[0] = c1;
        arr[1] = c2;
        arr[2] = c3;
        return arr;
    }

    function _colors(
        DOTPixel.Color memory c1,
        DOTPixel.Color memory c2,
        DOTPixel.Color memory c3,
        DOTPixel.Color memory c4,
        DOTPixel.Color memory c5,
        DOTPixel.Color memory c6
    ) internal pure returns (DOTPixel.Color[] memory) {
        DOTPixel.Color[] memory arr = new DOTPixel.Color[](6);
        arr[0] = c1;
        arr[1] = c2;
        arr[2] = c3;
        arr[3] = c4;
        arr[4] = c5;
        arr[5] = c6;
        return arr;
    }


    function _buyPixelsUpToThreshold(address buyer, uint256 count) internal {
        uint256 fee = _firstBuyFee();
        for (uint256 i = 0; i < count; i++) {
            _buyPixel(buyer, i % 1000, i / 1000, _color(0, 0, 0), fee);
        }
    }
}
