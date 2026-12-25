------------------------------ MODULE Social ------------------------------
EXTENDS Runtime, Integers
VARIABLES phase, sheet, offered, best, last, score, rival

\* The result screen, its share sheet and the handheld settings sheet.
\* Tier, Kept and Duel are tables printed from merit.js and challenge.js.
vars == <<phase,sheet,offered,best,last,score,rival>>
Scores == 0..4
Init == /\ phase="ready" /\ sheet="none" /\ offered=FALSE
        /\ best=-1 /\ last=-2 /\ score=0 /\ rival \in {-1} \cup Scores
Begin ==
 /\ sheet="none" /\ phase \in {"ready","over","pause"}
 /\ phase'=Phases[phase].start
 /\ offered'=IF phase="over" THEN FALSE ELSE offered
 /\ last'=IF phase="over" THEN -2 ELSE last
 /\ UNCHANGED <<sheet,best,score,rival>>
Finish(s,won) ==
 /\ phase="play"
 /\ phase'=Phases[phase].finish
 /\ score'=s
 /\ last'=IF won THEN Tier[s+1] ELSE -1
 /\ best'=Kept[best+2][last'+2]
 /\ offered'=TRUE
 /\ UNCHANGED <<sheet,rival>>
Step(e) ==
 /\ sheet="none" \/ e="hide"
 /\ phase'=Phases[phase][e]
 /\ offered'=IF phase'="ready" THEN FALSE ELSE offered
 /\ last'=IF phase'="ready" THEN -2 ELSE last
 /\ UNCHANGED <<sheet,best,score,rival>>
OpenShare == /\ phase="over" /\ offered /\ sheet="none" /\ sheet'="share" /\ UNCHANGED <<phase,offered,best,last,score,rival>>
OpenGrip == /\ phase \in {"ready","pause","over"} /\ sheet="none" /\ sheet'="grip" /\ UNCHANGED <<phase,offered,best,last,score,rival>>
Close == /\ sheet # "none" /\ sheet'="none" /\ UNCHANGED <<phase,offered,best,last,score,rival>>
Next ==
 \/ Begin \/ OpenShare \/ OpenGrip \/ Close
 \/ \E s \in Scores, won \in BOOLEAN: Finish(s,won)
 \/ \E e \in {"pause","hide","leave"}: Step(e)
Verdict == IF rival=-1 \/ last=-2 THEN "none" ELSE Duel[rival+1][score+1]
Safe ==
 /\ phase \in {"ready","play","pause","over"}
 /\ (phase="play" => sheet="none")
 /\ (sheet="share" => phase="over" /\ offered /\ last >= -1)
 /\ (offered <=> phase="over")
 /\ (offered => last >= -1)
 /\ best >= last /\ best \in -1..2
 /\ (last >= 0 => score >= Need[last+1])
 /\ (Verdict="beaten" <=> rival # -1 /\ last # -2 /\ score > rival)
 /\ (Verdict="tied" <=> rival # -1 /\ last # -2 /\ score = rival)
\* A medal, once earned, is never taken away.
Keeps == [][best' >= best]_vars
Spec == Init /\ [][Next]_vars
=============================================================================
