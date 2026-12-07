# Topology and Routing Explorer

Choose control and target on a line or complete graph. The specified strategy moves the control along a shortest path using SWAPs until adjacent to the target, applies CX, and optionally restores the layout. Assuming three CX per SWAP and bidirectional connectivity, CX count is 3×SWAP+1. This is a teaching strategy, not a general optimizer or runtime estimate.

<div id="routing-explorer"></div>

For a four-node line from 0 to 3, no restoration needs two SWAPs and seven CX; restoration needs four SWAPs and thirteen CX.

[Return to chapter fifteen](15.md)
