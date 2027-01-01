import numpy as np
from sklearn.metrics import (average_precision_score, confusion_matrix,
                             precision_recall_fscore_support, precision_recall_curve)


def threshold(y, scores):
    p, r, cuts = precision_recall_curve(y, scores)
    return float(cuts[np.argmax((2*p*r/(p+r+1e-12))[:-1])])


def evaluate(y, scores, cut):
    pred = scores >= cut
    matrix = confusion_matrix(y, pred)
    tn, fp, fn, tp = matrix.ravel()
    p, r, f, _ = precision_recall_fscore_support(y, pred, average="binary")
    return dict(precision=p, recall=r, f1=f, pr_auc=average_precision_score(y,scores),
                confusion=matrix.tolist(), false_alarm_rate=fp/(fp+tn), threshold=cut)
