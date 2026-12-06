# Grover Search Explorer

Choose qubit count n, marked count M and iterations r. The solid curve is exact Grover probability; the dashed curve is an independent classical sampling reference with replacement: r verified oracle queries and one final unverified guess, giving success 1−(1−M/N)^(r+1). This is not the best classical strategy; sampling without replacement can do better. Oracle construction and runtime are not measured.

<div id="grover-explorer"></div>

For N=8 and M=1 compare two iterations with three. More iterations may reduce success. The suggested integer is the first-peak candidate, not an unrestricted optimum.

[Return to chapter thirteen](13.md)
