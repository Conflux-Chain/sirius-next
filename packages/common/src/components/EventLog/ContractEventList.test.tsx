import { render } from '@testing-library/react';
import { expect, test, vi } from 'vitest';
import { ContractEventList } from './ContractEventList';
import { useContractDetail } from '../../utils/hooks/useContractDetail';

vi.mock('react-router-dom', () => ({ useLocation: () => ({ search: '' }) }));
vi.mock('../Table', () => ({
  Table: ({ title }: { title: () => React.ReactNode }) => title(),
}));
vi.mock('../CursorPagination', () => ({ CursorPagination: () => null }));
vi.mock('../Empty', () => ({ Empty: () => null }));
vi.mock('../../utils/hooks/useEventLogScan', () => ({
  useEventLogScan: () => ({ valid: true }),
}));
vi.mock('../../utils/hooks/useContractDetail', () => ({
  useContractDetail: vi.fn(() => ({
    data: { abi: [{ type: 'event', name: 'Upgrade', inputs: [] }] },
  })),
}));

test('requests the implementation ABI and passes its events to the search form', () => {
  const title = vi.fn(() => null);
  render(
    <ContractEventList
      space="evm"
      address="proxy"
      contractInfo={{ implementation: { address: 'implementation' } }}
      request={vi.fn()}
      columns={() => []}
      title={title}
    />,
  );
  expect(useContractDetail).toHaveBeenCalledWith('implementation', ['abi']);
  expect(title).toHaveBeenCalledWith(true, [
    { label: 'Upgrade()', value: expect.any(String) },
  ]);
});
