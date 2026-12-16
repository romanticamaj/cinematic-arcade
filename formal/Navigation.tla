---------------------------- MODULE Navigation ---------------------------
EXTENDS Runtime, Integers
VARIABLES page, index, popup, media, view, full
Init == /\ page \in {"exhibit","history","cast","flight"}
        /\ index \in 0..9 /\ popup=FALSE /\ media="off"
        /\ view=FALSE /\ full=FALSE

\* Navigation is checked separately from input sampling. A modal takes
\* precedence over page shortcuts. Media is a single exclusive channel.
Select(i) ==
 /\ ~popup /\ page # "flight"
 /\ index'=(i+10)%10
 /\ media'=IF media="film" THEN media ELSE "off"
 /\ UNCHANGED <<page,popup,view,full>>
Playback(k) ==
 /\ page="history" /\ ~popup
 /\ media'=IF media=k /\ k # "film" THEN "off" ELSE k
 /\ UNCHANGED <<page,index,popup,view,full>>
Next ==
 \/ Select(Prev[index+1]) \/ Select(NextIndex[index+1])
 \/ \E i \in 0..9: Select(i)
 \/ \E k \in {"film","listen","encore","preview","off"}: Playback(k)
 \/ /\ popup'=~popup
    /\ UNCHANGED <<page,index,media,view,full>>
 \/ /\ page="flight" /\ ~popup
    /\ ( (view'=~view /\ full'=full) \/ (full'=~full /\ view'=view) )
    /\ UNCHANGED <<page,index,popup,media>>
 \/ /\ media'="off" /\ popup'=FALSE
    /\ UNCHANGED <<page,index,view,full>>
Safe == /\ index \in 0..9
        /\ (page="history" \/ media="off")
        /\ (page="flight" \/ ~(view \/ full))
        /\ NextIndex[index+1]=(index+1)%10
        /\ Prev[index+1]=(index+9)%10
=========================================================================
