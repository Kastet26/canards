"""L'image cachée : choix des photos candidates dans Open Images (validation + test).
   Pour chaque sujet voulu, on garde les photos où il est seul, grand, entier, sans personne autour.
   python candidats.py  ->  <OI>/candidats.json"""
import os;OI=os.environ.get('OI','oi')   # dossier de travail (métadonnées d'Open Images, photos brutes, planches)
import csv,json,collections,sys
M=OI+'/meta/'
# sujets à cadre (classes « boxable ») : nom anglais de la classe
BOX="""Tortoise;Sea turtle;Magpie;Woodpecker;Bee;Starfish;Camel;Cat;Cattle;Dolphin;Harbor seal;Fox;Panda;Giraffe;Rhinoceros;Goldfish;Goat;Horse;Hamster;Jaguar (Animal);Kangaroo;Koala;Lynx;Lizard;Mouse;Ostrich;Penguin;Polar bear;Pig;Raven;Red panda;Rabbit;Squirrel;Scorpion;Snake;Sheep;Tiger;Zebra;Monkey;Lion;Chicken;Eagle;Owl;Duck;Hippopotamus;Crocodile;Spider;Deer;Frog;Elephant;Shark;Leopard;Porcupine;Cheetah;Lobster;Hedgehog;Otter;Bull;Caterpillar;Butterfly;Antelope;Jellyfish;Goose;Swan;Raccoon;Falcon;Snail;Dragonfly;Sea lion;Ladybug;Parrot;Sparrow;Turkey;Ant;Skunk;Crab;Seahorse;Alpaca;Armadillo;Whale;Brown bear;Dog;Squid;Mule;Shrimp;Oyster;Rays and skates;Beetle;Dinosaur;Bat (Animal);Canary;Blue jay;Centipede;Worm;
Apple;Croissant;Cucumber;Radish;Hot dog;Waffle;Pancake;Pretzel;Bagel;Popcorn;Burrito;Cheese;Muffin;Cookie;Pizza;Sushi;Taco;Strawberry;Tomato;Hamburger;Ice cream;Orange;Peach;Coconut;Cabbage;Carrot;Mango;Pineapple;Cake;Watermelon;Doughnut;Broccoli;Grapefruit;Bell pepper;Pomegranate;Banana;Lemon;Grape;Pear;Pumpkin;Potato;Mushroom;Egg (Food);French fries;Bread;Artichoke;Common fig;Zucchini;Garden Asparagus;Pasta;Honeycomb;Candy;Sandwich;Salad;Guacamole;Tart;Wine glass;Beer;Cocktail;Coffee cup;Teapot;Cantaloupe;Winter melon;Squash (Plant);Submarine sandwich;
Ladder;Toothbrush;Scissors;Umbrella;Backpack;Headphones;Sunglasses;Balloon;Lantern;Flashlight;Toaster;Alarm clock;Wall clock;Dice;Candle;Light bulb;Camera;Binoculars;Microphone;Hammer;Screwdriver;Wrench;Chainsaw;Axe;Kettle;Mug;Fork;Spoon;Knife;Frying pan;Corded phone;Suitcase;Glove;Boot;High heels;Sandal;Cowboy hat;Sombrero;Crown;Necklace;Watch;Coin;Calculator;Computer keyboard;Computer mouse;Laptop;Remote control;Stethoscope;Syringe;Snowman;Christmas tree;Teddy bear;Doll;Kite;Skull;Barrel;Vase;Mechanical fan;Sewing machine;Hair dryer;Lipstick;Perfume;Envelope;Book;Ruler;Stapler;Fire hydrant;Traffic light;Stop sign;Parking meter;Street light;Bench;Picnic basket;Tent;Parachute;Surfboard;Skateboard;Roller skates;Ski;Snowboard;Tennis racket;Tennis ball;Golf ball;Football;Rugby ball;Volleyball (Ball);Baseball glove;Bowling equipment;Dumbbell;Punching bag;Bicycle helmet;Flying disc;Billiard table;Tripod;Drill (Tool);Pencil sharpener;Washing machine;Bathtub;Toilet;Sink;Chair;Bed;Piano;Jug;Pitcher (Container);Mirror;Handbag;Briefcase;Tie;Sock;Scarf;Glasses;Earrings;Belt;Jeans;Lamp;Fireplace;Refrigerator;Television;Mobile phone;Wheel;Tire;Cannon;Sword;Bow and arrow;Missile;Bomb;Rifle;
Guitar;Violin;Cello;Drum;Trumpet;Trombone;Saxophone;French horn;Flute;Harp;Accordion;Banjo;Harmonica;Maracas;Organ (Musical Instrument);Oboe;Musical keyboard;
Bicycle;Motorcycle;Bus;Train;Truck;Taxi;Ambulance;Helicopter;Airplane;Rocket;Canoe;Gondola;Barge;Submarine;Jet ski;Tank;Limousine;Van;Golf cart;Snowmobile;Segway;Unicycle;Wheelchair;Snowplow;Boat;Car;
Lighthouse;Castle;Fountain;Skyscraper;Tower;Palm tree;Common sunflower;Rose;Lily;Lavender (Plant);Tree house;Swimming pool;Stairs;Beehive;Bronze sculpture;Maple;Willow;Houseplant;Flowerpot""".replace('\n','').split(';')
# sujets sans cadre (étiquettes d'image) : on prendra ce qu'il y a, à trier à l'œil
IMG="""Pyramid (structure);Windmill;Ferris wheel;Carousel;Hot air balloon;Igloo;Totem pole;Volcano;Waterfall;Rainbow;Iceberg;Geyser;Cactus;Fireworks;Flamingo;Toucan;Pelican;Puffin;Hummingbird;Chameleon;Iguana;Meerkat;Sloth;Lemur;Llama;Bison;Moose;Reindeer;Walrus;Gorilla;Chimpanzee;Orangutan;Wolf;Beaver;Kiwifruit;Avocado;Cherry;Raspberry;Blueberry;Corn;Garlic;Onion;Eggplant;Chili pepper;Walnut;Peanut;Baguette;Lollipop;Cotton candy;Gingerbread house;Chess;Dominoes;Compass;Hourglass;Anchor;Globe;Telescope;Typewriter;Bagpipes;Bell;Trophy;Roller coaster;Scarecrow;Suspension bridge;Tulip;Dandelion;Bonsai;Pagoda;Mosque;Cathedral;Opera house;Peacock;Lightning;Aurora;Glacier;Dune;Canyon;Coral reef;Sunflower;Macaron;Pineapple;Peafowl;Tram;Steam engine;Sailboat;Cruise ship;Tractor;Fire engine;Double-decker bus;Cable car;Gramophone;Sundial;Spiral staircase;Bridge;Arch bridge;Stonehenge;Maze;Lava;Cave;Stalactite;Snowflake;Dew;Spider web;Bird nest;Feather;Seashell;Conch;Pine cone;Acorn;Clover;Bamboo;Mangrove;Water lily;Lotus;Orchid;Daisy;Poppy;Daffodil;Hibiscus;Dahlia;Sea urchin;Sea anemone;Octopus;Clownfish;Stingray;Killer whale;Seal;Hermit crab;Mantis;Grasshopper;Wasp;Bumblebee;Firefly;Cicada;Moth;Hyena;Warthog;Wildebeest;Meerkat;Mongoose;Tapir;Anteater;Platypus;Wombat;Emu;Kiwi;Vulture;Stork;Heron;Kingfisher;Robin;Swallow;Pigeon;Seagull;Gull;Cormorant;Albatross;Macaw;Cockatoo;Budgerigar;Rooster;Peahen;Donkey;Pony;Yak;Water buffalo;Wild boar;Hare;Chipmunk;Marmot;Prairie dog;Guinea pig;Ferret;Weasel;Mole;Bat;Gecko;Komodo dragon;Alligator;Cobra;Python;Salamander;Newt;Toad;Tadpole;Pretzel;Bruschetta;Paella;Lasagne;Ravioli;Spaghetti;Dumpling;Spring roll;Samosa;Falafel;Kebab;Churro;Crêpe;Éclair;Profiterole;Tiramisu;Cheesecake;Brownie;Cupcake;Macaroon;Meringue;Marshmallow;Chocolate;Fondue;Omelette;Fried egg;Bacon;Sausage;Salami;Ham;Steak;Roast chicken;Lobster;Caviar;Olive;Pickle;Popsicle;Milkshake;Smoothie;Lemonade;Espresso;Cappuccino;Champagne;Whisky;Sake""".replace('\n','').split(';')
noms={}
for l in csv.reader(open(M+'oidv7-class-descriptions.csv',encoding='utf8')):noms[l[1]]=l[0]
box={}
for l in csv.reader(open(M+'class-descriptions-boxable.csv',encoding='utf8')):box[l[1]]=l[0]
manque=[b for b in BOX if b not in box];print('classes à cadre inconnues :',manque)
IMG=[i for i in dict.fromkeys(IMG) if i not in box];manqueI=[i for i in IMG if i not in noms];print('étiquettes inconnues :',manqueI);IMG=[i for i in IMG if i in noms]
PERS={box[x] for x in ['Person','Man','Woman','Boy','Girl','Human face','Human head','Human body']}
voulu={box[b]:b for b in BOX if b in box}
# toutes les boîtes, par image
B=collections.defaultdict(list)
for f in ['validation','test']:
    r=csv.reader(open(M+f+'-annotations-bbox.csv'));next(r)
    for l in r:B[l[0]].append((l[2],float(l[4]),float(l[5]),float(l[6]),float(l[7]),l[8]=='1',l[9]=='1',l[10]=='1',l[11]=='1',l[12]=='1'))
print(len(B),'images avec cadres')
info={}
for f in ['validation','test']:
    r=csv.reader(open(M+f+'-images-with-rotation.csv',encoding='utf8'));next(r)
    for l in r:info[l[0]]={'s':l[1],'u':l[3],'lic':l[4],'ap':l[5],'a':l[6],'t':l[7],'rot':l[11]}
C=collections.defaultdict(list)
for im,L in B.items():
    i=info.get(im)
    if not i or i['rot'] not in('','0','0.0') or 'by/2.0' not in i['lic']:continue
    if any(b[0] in PERS for b in L):continue
    par=collections.defaultdict(list)
    for b in L:par[b[0]].append(b)
    for lab,bs in par.items():
        if lab not in voulu or len(bs)!=1:continue
        b=bs[0];w=b[2]-b[1];h=b[4]-b[3];a=w*h
        if b[7] or b[8] or b[9] or b[6]:continue          # groupe, dessin, intérieur, coupé
        if a<.14 or a>.82 or w>.97 or h>.97:continue
        cx=(b[1]+b[2])/2;cy=(b[3]+b[4])/2
        note=-abs(a-.42)*1.2-abs(cx-.5)-abs(cy-.5)*.6-.04*max(0,len(L)-1)-(.15 if b[5] else 0)-(.5 if h>.9 else 0)
        C[voulu[lab]].append((note,im,[round(x,4) for x in b[1:5]]))
out={}
for k,L in C.items():L.sort(reverse=True);out[k]=[{'id':im,'b':bb,**info[im]} for n,im,bb in L[:45]]
print('sujets à cadre :',len(out),'sur',len(voulu));print('pauvres :',{k:len(v) for k,v in out.items() if len(v)<4},'absents :',[b for b in voulu.values() if b not in out])
# étiquettes d'image vérifiées à la main (Confidence 1)
vi={noms[i]:i for i in IMG};D=collections.defaultdict(list)
for f in ['val','test']:
    r=csv.reader(open(M+'oidv7-'+f+'-annotations-human-imagelabels.csv'));next(r)
    for l in r:
        if l[3]=='1' and l[2] in vi:D[vi[l[2]]].append(l[0])
out2={}
for k,L in D.items():
    R=[]
    for im in L:
        i=info.get(im)
        if not i or i['rot'] not in('','0','0.0') or 'by/2.0' not in i['lic']:continue
        bx=B.get(im,[])
        if any(b[0] in PERS for b in bx):continue
        R.append((len(bx),im))
    R.sort();out2[k]=[{'id':im,'b':None,**info[im]} for n,im in R[:45]]
print('étiquettes d\'image :',{k:len(v) for k,v in out2.items()})
json.dump({'box':out,'img':out2},open(OI+'/candidats.json','w'))
