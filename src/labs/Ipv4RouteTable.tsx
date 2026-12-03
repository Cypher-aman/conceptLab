import { routeDestination } from './forwardingTraces'
import { matchingRoutes, routes } from './packetEngine'

export default function Ipv4RouteTable({withdrawn,checked}:{withdrawn:boolean;checked:boolean}) {
  const [winner]=matchingRoutes(routeDestination,!withdrawn)
  return <section className="route-evidence" aria-label="Entry router’s routing table">
    <h4>Entry router’s routing table</h4>
    <p>Packet destination <strong>{routeDestination}</strong></p>
    <table><thead><tr><th scope="col">Address range</th><th scope="col">Next hop</th><th scope="col">Decision</th></tr></thead>
      <tbody>{[...routes].sort((a,b)=>b.mask-a.mask).map(route=>{
        const installed=route.mask!==24||!withdrawn
        return <tr key={route.network} data-winner={installed&&checked&&route===winner}>
          <th scope="row">{route.network}/{route.mask}</th>
          <td>{route.mask===0?'Internet gateway':route.next}</td>
          <td>{!installed?'Withdrawn':!checked?'Installed':route===winner?'Selected · longest match':'Matches · less specific'}</td>
        </tr>
      })}</tbody>
    </table>
    <p>The default route is listed for comparison. The diagram shows the two branches that reach the Lab server.</p>
  </section>
}
