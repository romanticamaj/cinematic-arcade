--------------------------- MODULE Controls ---------------------------
EXTENDS Runtime, Integers, Sequences, FiniteSets
VARIABLES button, phase, slots, pending, physical, panel, muted
vars == <<button, phase, slots, pending, physical, panel, muted>>
Sources == {"keyboard","thumb"}
Empty == [s \in Sources |-> "idle"]
Init == /\ button \in Buttons /\ phase = "ready" /\ slots = Empty
        /\ pending = {} /\ physical = {} /\ panel = "none" /\ muted = FALSE

\* Reference semantics use independent sets of fingers and undelivered taps.
Input(s,e) ==
 /\ phase="play" /\ panel="none"
 /\ slots'=[slots EXCEPT ![s]=Move[@][e]]
 /\ physical'=CASE e="down" -> physical \cup {s}
                [] e="sample" -> physical
                [] OTHER -> physical \ {s}
 /\ pending'=CASE e="down" -> pending \cup {s}
               [] e="up" -> pending
               [] OTHER -> pending \ {s}
 /\ UNCHANGED <<button,phase,panel,muted>>

Clear == /\ slots'=Empty /\ pending'={} /\ physical'={}
Lifecycle(e) ==
 /\ panel="none" \/ e="hide"
 /\ phase'=Phases[phase][e]
 /\ IF phase'#phase \/ e="rotate" \/ e="hide" THEN Clear
    ELSE UNCHANGED <<slots,physical,pending>>
 /\ panel'=IF e="hide" THEN "none" ELSE panel
 /\ UNCHANGED <<button,muted>>

Blur ==
 /\ slots'=[slots EXCEPT !["keyboard"]="idle"]
 /\ physical'=physical \ {"keyboard"} /\ pending'=pending \ {"keyboard"}
 /\ UNCHANGED <<phase,panel,button,muted>>

Overlay ==
 /\ IF panel="none"
    THEN /\ panel' \in IF phase="play" THEN {"resumeHelp"} ELSE {"notes","cast","help"}
         /\ phase'=IF phase="play" THEN "pause" ELSE phase

    ELSE /\ panel'="none" /\ phase'=IF panel="resumeHelp" THEN "play" ELSE phase
 /\ Clear /\ UNCHANGED <<button,muted>>

Next ==
 \/ \E s \in Sources,e \in {"down","up","cancel","sample"}: Input(s,e)
 \/ \E e \in {"start","pause","finish","hide","rotate","leave"}: Lifecycle(e)
 \/ Blur \/ Overlay
 \/ muted'=~muted /\ UNCHANGED <<phase,panel,slots,button,pending,physical>>

NoLostTap ==
 /\ {s \in Sources: slots[s] # "idle"} = physical \cup pending
 /\ {s \in Sources: slots[s] \in {"seen","held"}} = physical
 /\ {s \in Sources: slots[s] \in {"held","tap"}} = pending
Isolation == phase="play" \/ (slots=Empty /\ physical={} /\ pending={})
LifecycleOK ==
 /\ Phases[phase]["hide"] = IF phase="play" THEN "pause" ELSE phase
 /\ Phases[phase]["pause"] = CASE phase="play" -> "pause" [] phase="pause" -> "play" [] OTHER -> phase
 /\ Phases[phase]["start"]="play"
 /\ Phases[phase]["finish"] = IF phase="play" THEN "over" ELSE phase
 /\ Phases[phase]["rotate"]=phase
 /\ Phases[phase]["leave"] = IF phase="pause" THEN "ready" ELSE phase
 /\ ExitChoice[phase] = IF phase="pause" THEN <<"confirm","leave">> ELSE <<"ignore","ignore">>
ModeLock ==
 LET modes == {"practice","arcade","expert"}
 IN /\ Records["arcade"]="score"
    /\ \A a,b \in modes:
       /\ Selected[phase][a][b] = (IF phase \in {"ready","over"} THEN b ELSE a)
       /\ (Records[a]=Records[b]) = (a=b)
Mapping ==
 LET key == button[2]
     lane == button[1]="cloudline"
 IN CASE key \in {"ArrowLeft","KeyA"} -> button[3]=IF lane THEN "lane0" ELSE IF key="KeyA" /\ button[1]="starfall" THEN "strafeL" ELSE "left"
      [] key \in {"ArrowRight","KeyD"} -> button[3]=IF lane THEN IF key="KeyD" THEN "lane0" ELSE "lane2" ELSE IF key="KeyD" /\ button[1]="starfall" THEN "strafeR" ELSE "right"
      [] key="ArrowUp" -> button[3]="up"
      [] key="ArrowDown" -> button[3]=IF lane THEN "lane1" ELSE "down"
      [] OTHER -> TRUE
GateFeedback == button[6] = (button[5] # 0)
FlightDirection == \A i \in 0..15:
 /\ Flight[i+1][1] = ((i \div 2)%2) - (i \div 8)
 /\ Flight[i+1][2] = (i%2) - ((i \div 4)%2)
Projection == \A i \in 1..Len(Angles): \A d \in 1..4:
   (Angles[i][d]+Quadrants[i]) % 4 = d-1
=======================================================================
