import json
from pathlib import Path
import numpy as np
from sklearn.ensemble import IsolationForest, RandomForestClassifier
from generate_data import FEATURES, dataset, HORIZON
from evaluate import evaluate, threshold

root = Path(__file__).resolve().parent
data = dataset()
x = data[FEATURES].to_numpy(dtype=np.float32)
y = data.target.to_numpy()
train = data.machine < 180
valid = data.machine.between(180,239)
test = data.machine >= 240
iso = IsolationForest(n_estimators=40, max_samples=128, random_state=12).fit(x[train & ~y])
rf = RandomForestClassifier(n_estimators=48, max_depth=6, min_samples_leaf=10,
                            random_state=13).fit(x[train], y[train])
scores = dict(vibration=x[:,1], anomaly=-iso.score_samples(x), risk=rf.predict_proba(x)[:,1])
metrics = {k:evaluate(y[test], v[test], threshold(y[valid], v[valid])) for k,v in scores.items()}
(root/"metrics.json").write_text(json.dumps(metrics,indent=2))


def export(estimator, isolation):
    tree = estimator.tree_
    return [[int(l),int(r),int(f),float(b)] if l>=0 else
            [int(tree.n_node_samples[i]) if isolation else float(tree.value[i,0,1]/tree.value[i].sum())]
            for i,(l,r,f,b) in enumerate(zip(tree.children_left, tree.children_right,
                                             tree.feature, tree.threshold))]


model = dict(features=FEATURES, horizon=HORIZON, samples=iso.max_samples_,
             anomaly=[export(e, True) for e in iso.estimators_],
             risk=[export(e, False) for e in rf.estimators_],
             cuts={k:m["threshold"] for k,m in metrics.items()})
(root.parent/"public/models.json").write_text(json.dumps(model,separators=(",",":")))
vectors = [[x[i].tolist(),scores["anomaly"][i],scores["risk"][i]] for i in np.flatnonzero(test)[::47]]
(root/"parity.json").write_text(json.dumps(vectors))
