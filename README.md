# Ciné-Salon 2.0 — Powered by Black Codeur

## Démarrage en local
1. Installe Node.js 18 ou supérieur.
2. Ouvre un terminal dans ce dossier.
3. Lance `npm install`.
4. Lance `npm start`.
5. Ouvre `http://localhost:3000`.

## Mise en ligne
Héberge ce projet sur un hébergeur qui accepte les applications Node.js et les WebSockets (par exemple un VPS ou un service Node compatible). Définis la commande de démarrage `npm start`. Le port est lu depuis `PORT`.

Aucune clé API n'est nécessaire. Le serveur Node est toutefois nécessaire pour relier les utilisateurs et le chat.

## Fonctionnalités
- Création et entrée dans une salle avec code
- Contrôle de navigation par l'hôte
- Chat et liste des participants
- Partage d'écran via WebRTC (connexion directe entre navigateurs)
- Interface responsive

## Limites importantes
- Le navigateur intégré utilise une iframe. Certains sites refusent volontairement d'être affichés dans une iframe (X-Frame-Options / CSP). Pour ces sites, l'hôte peut partager son écran.
- Le partage d'écran exige HTTPS en production (ou localhost en développement) et une autorisation explicite du navigateur.
- La qualité et la connectivité WebRTC dépendent du réseau et des paramètres NAT. Le STUN public aide à établir certaines connexions, mais certains réseaux peuvent nécessiter un serveur TURN, qui n'est pas inclus.
- Le serveur garde les salles en mémoire : elles disparaissent lorsque le serveur redémarre.
- La limite est de 12 participants par salle. Le partage d'écran en maillage peut devenir lourd avec beaucoup de participants.
- Ce projet ne contourne pas les protections d'accès des plateformes de streaming. Chaque participant doit avoir les droits d'accès nécessaires.
