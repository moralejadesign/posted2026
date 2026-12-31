import { NETWORKS, type Network } from '../story/schema'

const NAMES: Record<Network, string> = { linkedin: 'LinkedIn', x: 'X' }

export type Chosen = { network: Network; onNetwork: (network: Network) => void }

export const Choice = ({ network, onNetwork, label }: Chosen & { label: string }) => (
  <div className="choice" role="group" aria-label={label}>
    {NETWORKS.map((one) => (
      <button key={one} type="button" aria-pressed={one === network} onClick={() => onNetwork(one)}>
        {NAMES[one]}
      </button>
    ))}
  </div>
)
