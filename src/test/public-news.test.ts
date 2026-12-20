import { describe, expect, it, vi } from 'vitest';
import { publicNewsOptions } from '@/components/PublicNews';
const mocks = vi.hoisted(() => ({ from: vi.fn(), result: { data: [] as unknown[], error: null as unknown } }));
vi.mock('@/integrations/supabase/client', () => ({ supabase: { from: mocks.from } }));
function prepare() {
  const chain = { select: vi.fn(), order: vi.fn(), limit: vi.fn() };
  chain.select.mockReturnValue(chain);
  chain.order.mockReturnValue(chain);
  chain.limit.mockImplementation(async () => mocks.result);
  mocks.from.mockReturnValue(chain);
  return chain;
}
describe('approved public news access', () => {
  it('reads only approved public copies, not private announcements', async () => {
    vi.clearAllMocks();
    const approved = { id: 'approved', title: 'End of First Term', body: 'Approved message' };
    mocks.result = { data: [approved], error: null };
    const chain = prepare();
    const query = publicNewsOptions.queryFn as () => Promise<unknown>;
    expect(await query()).toEqual([approved]);
    expect(mocks.from).toHaveBeenCalledExactlyOnceWith('public_school_news');
    expect(chain.select).toHaveBeenCalledWith('id,title,body,published_at');
  });
  it('does not fall back to private announcements when public news fails', async () => {
    vi.clearAllMocks();
    const error = new Error('Public news unavailable');
    mocks.result = { data: [], error };
    prepare();
    const query = publicNewsOptions.queryFn as () => Promise<unknown>;
    await expect(query()).rejects.toThrow(error);
    expect(mocks.from).toHaveBeenCalledExactlyOnceWith('public_school_news');
  });
});
