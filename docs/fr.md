# Tech Controllers

Régulateurs de chauffage TECH Sterowniki (eModul) : zones, consignes, températures, vannes et mode.

## Installation

1. Dans Gladys, ouvrez **Intégrations**, puis le store des intégrations externes.
2. Cherchez **Tech Controllers** et cliquez sur **Installer**.
3. Attendez le démarrage du conteneur : l'intégration apparaît dans la liste.

## Configuration

1. Saisissez l'identifiant et le mot de passe de votre compte [emodul.eu](https://emodul.eu) (celui de l'application mobile eModul / Tech).
2. Réglez si besoin l'intervalle de rafraîchissement (120 s par défaut, une minute minimum).
3. Enregistrez, puis cliquez sur **Tester la connexion** : le nombre de zones trouvées s'affiche.
4. L'intégration joint les régulateurs par le **cloud Tech** : il n'existe pas d'API locale, une connexion internet est donc nécessaire. Le mot de passe est conservé par Gladys et jamais écrit dans les logs.

## Utilisation

Ouvrez l'onglet **Découverte** : chaque zone de chauffage de vos régulateurs est proposée comme appareil. Une zone expose une température, une température de consigne (la seule modifiable), un indicateur _vanne ouverte_, le mode (programme, température constante...) et l'humidité si la sonde en a une.

Modifier la consigne maintient une température constante dans la zone, comme l'application mobile. Les valeurs sont actualisées à l'intervalle configuré.

## Scènes et tableaux de bord

- **Déclencheur** _Vanne ouverte ou fermée_ : émis quand une zone commence ou cesse de chauffer (filtres : zone et état ; variables : zone, état, température, consigne).
- **Actions** : _Régler la consigne d'une zone_ et _Actualiser les zones_.
- **Widget** _Zones de chauffage_ : température en direct de chaque zone, état des vannes et bouton d'actualisation.

## Aide

Une question ou un problème ? Posez-la sur le [forum de la communauté Gladys](https://community.gladysassistant.com) ou ouvrez un ticket sur le [dépôt GitHub](https://github.com/gboulvin/gladys-tech-controllers/issues). Sans lien avec TECH Sterowniki ; l'API du cloud n'est pas officielle et peut changer.
