import { request, response } from 'express';
import { enforceErrorResponseContract } from '../../middleware/errorResponseContract';
import { getPostingBalance, getTransactionHistory, getWalletSummary } from '../../controllers/wallet/walletQueryController';
import { getPlansWalletDashboard } from '../../controllers/payment/paymentQueryController';
import { AppError } from '@esparex/core';
import { DashboardFacade, getPostingBalanceByUserId } from '@esparex/core/domains/payments';

jest.mock('@esparex/core/domains/payments', () => {
    const fail = async () => { throw new Error('private database detail'); };
    return {
        getPostingBalanceByUserId: jest.fn(fail),
        getTransactionHistoryByUserId: fail,
        getWalletSummaryByUserId: fail,
        DashboardFacade: { getDashboardSnapshot: jest.fn() },
    };
});

function exchange(statusCode = 200) {
    const req: typeof request = Object.create(request, {
        requestId: { value: 'test-id' }, user: { value: { _id: 'abc' } },
        query: { value: {} }, path: { value: '/wallet' },
    });
    const json = jest.fn();
    const res: typeof response = Object.assign(Object.create(response), { statusCode, json });
    enforceErrorResponseContract(req, res, jest.fn());
    return { req, res, json };
}

describe.each([200, 500])('response middleware with status %i', status => {
    it.each([[null], [undefined], [[]], ['text'], [false], [0]])('preserves %p', value => {
        const { res, json } = exchange(status);
        res.json(value);
        expect(json).toHaveBeenCalledWith(value);
    });
});

it.each([getPostingBalance, getWalletSummary, getTransactionHistory])('redacts wallet exceptions', async controller => {
    const { req, res, json } = exchange();
    await controller(req, res);
    expect(res.statusCode).toBe(500);
    expect(json.mock.calls[0][0]).toMatchObject({ success: false, meta: { requestId: 'test-id' } });
    expect(JSON.stringify(json.mock.calls)).not.toContain('private database detail');
});

it('preserves unavailable wallet status without exposing private details', async () => {
    const { req, res, json } = exchange();
    jest.mocked(getPostingBalanceByUserId).mockRejectedValueOnce(new AppError('private detail', 503));
    await getPostingBalance(req, res);
    expect(res.statusCode).toBe(503);
    expect(JSON.stringify(json.mock.calls)).not.toContain('private detail');
});

it('rejects malformed snapshots before serialization', async () => {
    const { req, res, json } = exchange();
    (DashboardFacade.getDashboardSnapshot as jest.Mock).mockResolvedValueOnce({ wallet: null });
    await getPlansWalletDashboard(req, res);
    expect(res.statusCode).toBe(500);
    expect(json.mock.calls[0][0]).toMatchObject({ success: false, data: null });
});

it('preserves nullable fields and strips unknown wallet properties', async () => {
    const { req, res, json } = exchange();
    const wallet = {
        userId: 'abc', paidAdCredits: 0, monthlyFreeAdsTotal: 0, monthlyFreeAdsUsed: 0,
        monthlyFreeAdsRemaining: 0, smartAlertSlots: 0, freeAlertSlotsBase: 0,
        paidAlertSlots: 0, spotlightCredits: 0, topAdCredits: 0, nextMonthlyResetDate: null,
    };
    const data = { subscription: null, creditPacks: [], activePromotions: [], recentPayments: [], recentUsage: [] };
    (DashboardFacade.getDashboardSnapshot as jest.Mock).mockResolvedValueOnce({ ...data, wallet: { ...wallet, internal: true } });
    await getPlansWalletDashboard(req, res);
    expect(json).toHaveBeenCalledWith({ success: true, data: { ...data, wallet } });
});
