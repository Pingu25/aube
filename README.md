# Aube

Lampe de réveil faite maison. Un ESP32-C3 pilote un ruban LED blanc chaud / blanc froid, et une page web sert de télécommande.

Le téléphone reste sur le Wi-Fi de la maison. Pas d’application à installer : Safari, puis **Sur l’écran d’accueil**.

## Matériel

- ESP32-C3 Super Mini
- Ruban BTF-LIGHTING FCOB CCT, 3000–6000 K, 24 V
- Alimentation 24 V
- Deux modules MOSFET LR7843
- GPIO3 = blanc chaud, GPIO4 = blanc froid
- PWM 14 bits à 1 kHz, dither sigma-delta d’ordre 2, lissage court de la consigne
- Intensité allumée entre `BRI_MIN` (75) et `BRI_MAX` (16383), définis dans le firmware

## Dossiers

```
gui/                 page, style, script, icônes
firmware/aube/       croquis Arduino
tools/pack_gui.py    prépare les fichiers pour le firmware
```

`firmware/aube/secrets.h` sert au premier démarrage. Il n’est pas dans Git. Copier `secrets.example.h` et remplir les deux lignes. Ensuite, le réseau se choisit dans Réglages : la lampe le garde en mémoire.

## Utilisation

1. Brancher l’ESP32 en USB.
2. Préparer l’interface, puis compiler et envoyer le firmware :

```bash
python3 tools/pack_gui.py
arduino-cli compile --fqbn esp32:esp32:nologo_esp32c3_super_mini --build-property build.partitions=min_spiffs firmware/aube
arduino-cli upload -p /dev/ttyACM0 --fqbn esp32:esp32:nologo_esp32c3_super_mini firmware/aube
```

3. Ouvrir `http://aube.local/` ou l’adresse IP affichée au démarrage.

Si le Wi-Fi de la maison est absent, le point d’accès `Aube` reste disponible à `http://192.168.4.1/`. Dans Réglages, rechercher les réseaux, en choisir un, saisir le mot de passe, puis connecter.

## Ce que fait la lampe

- **Lampe** : On prend la main. Off rend la main aux alarmes.
- **Intensité** : le curseur va de 0 % à 100 %. 0 % est la plus basse lumière utile. Off éteint vraiment la lampe.
- **Alarmes** : montée de 1 à 30 min, maintien de 1 à 30 min. Plusieurs alarmes en même temps : le plus fort de chaque canal gagne.
- **Courbe** : `Linéaire` monte régulièrement. Plus l’exposant est haut, plus le début reste faible.
- **Extinction auto** : tous les jours, à l’heure choisie, fondu de 30 secondes puis lampe éteinte. Une alarme qui commence ensuite peut rallumer.
- Les alarmes tournent dans le firmware, même téléphone fermé.

L’heure, la date, le lever et le coucher du soleil sont sur l’accueil. Le soleil vient de [sunrise-sunset.org](https://sunrise-sunset.org). Paris par défaut, ou la position du téléphone si elle est autorisée.

Langues : français, anglais, allemand.
