# Human operations · V0.3.1.1

Three original procedural rigs stand on 310 mm work decks. Each has a pelvis, tapered jacket, neck, head, eye protection, helmet, boots, gloves and separate arm and leg links. Colours distinguish assignments. The wheel operator wears ear defenders. The inspector carries a probe rigidly on the right glove.

src/worker.ts uses a two-segment construction for elbows and knees. It projects a preferred bend direction perpendicular to the line from the shoulder or hip to the hand or foot. A cosine-law solution places the joint. Torso lean and yaw move the shoulder origin. Local hand goals are transformed from the workstation frame before solving. Path distance sets stride phase, with lift gated by authored travel windows. Breath and head movement use simulation time and a worker offset. Pause and seek need no animation mixer history.

src/operations.ts drives idle, wait, look, walk, approach, reach, grip, push, pull, assisted carry, tool use, inspection, release and return. White guides the door by the handle. Yellow guides the front right assist while three other spindles run automatically. Orange waits for the gate sweep, checks the panel gap, observes a powered hood cycle and reaches for the terminal. The measuring device remains in hand. The hood uses a scripted assisted hinge. There is no hand lifting force simulation.

Workers approach from the positive Z side. The four original grip robots park during manual fitting. Other tools operate behind the line or in a separate time window. Debug axes, boxes and robot envelopes are diagnostics. They cannot certify separation or industrial safety.

The rigs use approximate reach, including link stretch for extreme targets. There is no full-body collision solver, articulated finger grip or planted-foot constraint. Some sliding, intersections and slight hand offsets can remain, particularly during turns. Staging, readings and cycle times are illustrative.

