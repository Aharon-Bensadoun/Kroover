cd "$(dirname "$0")/.."
[ -f jeu/public/mer.webp ] || python outils/matieres.py
for l in $(python -c "
import sys; sys.path.insert(0,'outils'); import dessins
for n in ['epine','porte','poutre','muret','temple','cloche','portique','rocher','lanterne','coffre','amulette','statue','tete']: print(n,*dessins.O[n][1:],sep=':')"); do IFS=: read n fin tri tex <<< "${l//$'\r'/}"; [ -f objets/glb/$n.glb ] || python outils/modele3d.py objets/dessins/$n.png objets/glb/$n.glb 42 $tri $tex $fin; done
