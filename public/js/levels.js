// Level data for Void Runner — 30 levels
// Tile types: 0=empty, 1=solid, 2=spike

const Levels = {
  TILE_SIZE: 32,
  levels: [],
  TOTAL_LEVELS: 30,

  init() { this._buildAllLevels(); },
  getLevel(n) { return this.levels[n - 1] || null; },

  _buildAllLevels() {
    this.levels = [];
    for (let i = 1; i <= this.TOTAL_LEVELS; i++) {
      this.levels.push(this['_level' + i]());
    }
  },

  _parseMap(strings) {
    const tiles = [];
    for (let y = 0; y < strings.length; y++) {
      tiles[y] = [];
      for (let x = 0; x < strings[y].length; x++) {
        tiles[y][x] = strings[y][x] === '1' ? 1 : (strings[y][x] === '2' ? 2 : 0);
      }
    }
    return tiles;
  },

  // Helper: generate an open map (walls on edges only)
  _openMap(w, h) {
    const rows = [];
    for (let y = 0; y < h; y++) {
      if (y === 0 || y === h - 1) { rows.push('1'.repeat(w)); }
      else { rows.push('1' + '0'.repeat(w - 2) + '1'); }
    }
    return rows;
  },

  // L1: Tutorial — basic movement and jumping
  _level1() {
    const map = this._openMap(50, 24);
    return { tiles: this._parseMap(map), width: 50, height: 24, start:{x:2,y:22}, exit:{x:47,y:22},
      collectibles: [{x:10,y:21},{x:18,y:21},{x:26,y:21},{x:35,y:21},{x:43,y:21}],
      hazards:[], movingPlatforms:[],
      hints:[{x:4,y:21,text:'WASD/Arrows to move'},{x:20,y:21,text:'SPACE to jump (hold for higher)'},{x:40,y:21,text:'Reach the green EXIT!'}]
    };
  },
  // L2: Wall jumping introduction — climb via wall-kick shafts
  _level2() {
    const map = [
      '11111111111111111111111111111111111111111111',
      '10000000000000000000000000000000000000000001',
      '10000000000000000000000000000000000000000001',
      '10000100010000000000000000000000000000000001',
      '10000100010000000000000000000000000000000001',
      '10000100010000000000000000000000000000000001',
      '10000100010000000000000000000000000000000001',
      '10000100010000100010000000000000000000000001',
      '10000100010000100010000000000000000000000001',
      '10000100010000100010000000000000000000000001',
      '10000100010000100010000000000000000000000001',
      '10000100010000100010000100010000000000000001',
      '10000100010000100010000100010000000000000001',
      '10000100010000100010000100010000000000000001',
      '10000100010000100010000100010000000000000001',
      '10000100010000100010000100010000100010000001',
      '10000100010000100010000100010000100010000001',
      '10000100010000100010000100010000100010000001',
      '10000100010000100010000100010000100010000001',
      '10000100010000100010000100010000100010000001',
      '10000100010000100010000100010000100010000001',
      '10000100010000100010000100010000100010000001',
      '10000100010000100010000100010000100010000001',
      '11111111111111111111111111111111111111111111',
    ];
    return { tiles: this._parseMap(map), width: 44, height: 24, start:{x:2,y:22}, exit:{x:41,y:1},
      collectibles:[{x:7,y:18},{x:7,y:8},{x:16,y:14},{x:16,y:9},{x:25,y:16},{x:34,y:17}],
      hazards:[], movingPlatforms:[],
      hints:[{x:6,y:21,text:'Wall-kick: press into wall + JUMP'}]
    };
  },
  // L3: Platforms and collectibles in harder spots
  _level3() {
    const map = [
      '11111111111111111111111111111111111111111111111111111111',
      '10000000000000000000000000000000000000000000000000000001',
      '10000000000000000000000000000000000000000000000000000001',
      '10000000000000000000000000000000000000000000000000000001',
      '10000000000000000000000000000000000000000000000000000001',
      '10000000000000000000000000000000000000000000000000000001',
      '10000000000000000000000000000000000000000000000000000001',
      '10000000000000000000000000000000000000000000000000000001',
      '10000000000000000000000000000000000000000000000000000001',
      '10000000000000000000000000000000000000000000000000000001',
      '10000000000000000000000000000000000000000000000000000001',
      '10000000000000000000000000000000000000000000000000000001',
      '10000000000000000000000000000000000000000000000001110001',
      '10000000000000000000000000000000000000000000000000000001',
      '10000000000000000000000000000000000001110000000000000001',
      '10000000000000000000000000000000000000000000000000000001',
      '10000000000000000000000000001110000000000000000000000001',
      '10000000000000000000000000000000000000000000000000000001',
      '10000000000000000001110000000000000000000000000000000001',
      '10000000000000000000000000000000000000000000000000000001',
      '10000000000011100000000000000000000000000000000000000001',
      '10000000000000000000000000000000000000000000000000000001',
      '10000000000000000000000000000000000000000000000000000001',
      '11111111111111111111111111111111111111111111111111111111',
    ];
    return { tiles: this._parseMap(map), width: 56, height: 24, start:{x:2,y:22}, exit:{x:53,y:22},
      collectibles:[{x:13,y:19},{x:21,y:17},{x:30,y:15},{x:39,y:13},{x:51,y:11},{x:10,y:20}],
      hazards:[], movingPlatforms:[],
      hints:[{x:5,y:20,text:'Jump up the platforms to collect all dots!'}]
    };
  },
  // L4: Introduce mines
  _level4() {
    const map = this._openMap(50, 24);
    return { tiles: this._parseMap(map), width: 50, height: 24, start:{x:2,y:22}, exit:{x:47,y:22},
      collectibles:[{x:11,y:20},{x:20,y:20},{x:28,y:20},{x:37,y:20},{x:44,y:20}],
      hazards:[
        {type:'mine',x:8,y:22},{type:'mine',x:14,y:22},{type:'mine',x:20,y:22},
        {type:'mine',x:26,y:22},{type:'mine',x:32,y:22},{type:'mine',x:38,y:22},{type:'mine',x:44,y:22}
      ],
      movingPlatforms:[],
      hints:[{x:5,y:20,text:'Jump over the mines!'}]
    };
  },

  // L5: Moving platforms over gaps — fall = death
  _level5() {
    const map = this._openMap(52, 24);
    const tiles = this._parseMap(map);
    // Floor only at start and end
    for (let x = 1; x < 5; x++) tiles[21][x] = 1;
    for (let x = 47; x < 51; x++) tiles[21][x] = 1;
    // Spikes across the entire bottom (death pit)
    for (let x = 5; x < 47; x++) tiles[22][x] = 2;
    return { tiles, width: 52, height: 24, start:{x:2,y:20}, exit:{x:49,y:20},
      collectibles:[{x:14,y:17},{x:22,y:15},{x:30,y:17},{x:38,y:15},{x:44,y:17}],
      hazards:[], hints:[{x:3,y:18,text:'Ride the platforms! Fall = death!'}],
      movingPlatforms:[
        {x:7,y:20,w:3,h:1,axis:'x',speed:60,range:7},
        {x:18,y:20,w:3,h:1,axis:'x',speed:70,range:7},
        {x:30,y:20,w:3,h:1,axis:'x',speed:55,range:6},
        {x:40,y:20,w:3,h:1,axis:'x',speed:65,range:5}
      ]
    };
  },
  // L6: Lasers — timing sections
  _level6() {
    const map = this._openMap(52, 24);
    return { tiles: this._parseMap(map), width: 52, height: 24, start:{x:2,y:22}, exit:{x:49,y:22},
      collectibles:[{x:10,y:20},{x:18,y:20},{x:26,y:20},{x:34,y:20},{x:42,y:20},{x:48,y:20}],
      hazards:[
        {type:'laser',x1:8,y1:1,x2:8,y2:23,onTime:2,offTime:2,offset:0},
        {type:'laser',x1:16,y1:1,x2:16,y2:23,onTime:2,offTime:2,offset:1},
        {type:'laser',x1:24,y1:1,x2:24,y2:23,onTime:1.5,offTime:2,offset:0},
        {type:'laser',x1:32,y1:1,x2:32,y2:23,onTime:1.5,offTime:2,offset:1},
        {type:'laser',x1:40,y1:1,x2:40,y2:23,onTime:1.5,offTime:1.5,offset:0},
        {type:'laser',x1:46,y1:1,x2:46,y2:23,onTime:1.2,offTime:1.8,offset:0.6}
      ],
      movingPlatforms:[], hints:[{x:4,y:20,text:'Wait for lasers off, then dash!'}]
    };
  },
  // L7: Crumbling platforms + spikes below
  _level7() {
    const map = this._openMap(50, 24);
    const tiles = this._parseMap(map);
    for (let x = 1; x < 4; x++) tiles[18][x] = 1; // start platform
    for (let x = 46; x < 49; x++) tiles[18][x] = 1; // end platform
    for (let x = 1; x < 49; x++) tiles[22][x] = 2; // spikes
    return { tiles, width: 50, height: 24, start:{x:2,y:17}, exit:{x:47,y:17},
      collectibles:[{x:10,y:15},{x:18,y:13},{x:26,y:15},{x:34,y:13},{x:42,y:15}],
      hazards:[], movingPlatforms:[],
      crumblingPlatforms:[
        {x:5,y:18,w:3},{x:10,y:18,w:3},{x:15,y:18,w:3},{x:20,y:18,w:3},
        {x:25,y:18,w:3},{x:30,y:18,w:3},{x:35,y:18,w:3},{x:40,y:18,w:3}
      ],
      hints:[{x:4,y:15,text:'Crumbling platforms! Move fast!'}]
    };
  },
  // L8: Wind zones introduction
  _level8() {
    const map = this._openMap(52, 24);
    return { tiles: this._parseMap(map), width: 52, height: 24, start:{x:2,y:22}, exit:{x:49,y:22},
      collectibles:[{x:12,y:10},{x:25,y:6},{x:38,y:10},{x:45,y:4}],
      hazards:[{type:'mine',x:15,y:22},{type:'mine',x:30,y:22},{type:'mine',x:42,y:22}],
      movingPlatforms:[],
      windZones:[
        {x:8,y:1,w:8,h:22,forceX:0,forceY:-400},
        {x:22,y:1,w:8,h:22,forceX:0,forceY:-500},
        {x:36,y:1,w:8,h:22,forceX:0,forceY:-400}
      ],
      hints:[{x:6,y:20,text:'Wind zones push you up! Use them to reach heights.'}]
    };
  },

  // L9: Conveyor belts (visual on floor, push player horizontally)
  _level9() {
    const map = this._openMap(50, 24);
    return { tiles: this._parseMap(map), width: 50, height: 24, start:{x:2,y:22}, exit:{x:47,y:22},
      collectibles:[{x:10,y:20},{x:22,y:20},{x:32,y:20},{x:42,y:20},{x:46,y:20}],
      hazards:[{type:'mine',x:16,y:22},{type:'mine',x:25,y:22},{type:'mine',x:36,y:22}],
      movingPlatforms:[],
      conveyors:[
        {x:5,y:22,w:8,speed:120},{x:18,y:22,w:6,speed:-100},
        {x:28,y:22,w:8,speed:140},{x:40,y:22,w:6,speed:-120}
      ],
      hints:[{x:3,y:20,text:'Conveyor belts push you! Fight or ride them.'}]
    };
  },
  // L10: Disappearing platforms
  _level10() {
    const map = this._openMap(52, 24);
    const tiles = this._parseMap(map);
    for (let x = 1; x < 5; x++) tiles[20][x] = 1;
    for (let x = 47; x < 51; x++) tiles[20][x] = 1;
    for (let x = 1; x < 51; x++) tiles[22][x] = 2;
    return { tiles, width: 52, height: 24, start:{x:2,y:19}, exit:{x:49,y:19},
      collectibles:[{x:12,y:17},{x:20,y:15},{x:30,y:17},{x:40,y:15},{x:46,y:11}],
      hazards:[], movingPlatforms:[],
      disappearingPlatforms:[
        {x:7,y:20,w:3,onTime:2,offTime:1.5,offset:0},
        {x:13,y:20,w:3,onTime:2,offTime:1.5,offset:1},
        {x:19,y:20,w:3,onTime:2,offTime:1.5,offset:0},
        {x:25,y:20,w:3,onTime:2,offTime:1.5,offset:1},
        {x:31,y:20,w:3,onTime:2,offTime:1.5,offset:0},
        {x:37,y:20,w:3,onTime:2,offTime:1.5,offset:1},
        {x:43,y:20,w:3,onTime:2,offTime:1.5,offset:0}
      ],
      hints:[{x:4,y:17,text:'Platforms blink in and out! Time your jumps.'}]
    };
  },
  // L11: Gravity-flip zones
  _level11() {
    const map = this._openMap(52, 24);
    return { tiles: this._parseMap(map), width: 52, height: 24, start:{x:2,y:22}, exit:{x:49,y:1},
      collectibles:[{x:10,y:4},{x:20,y:20},{x:30,y:4},{x:40,y:20},{x:48,y:10}],
      hazards:[{type:'mine',x:15,y:22},{type:'mine',x:15,y:1},{type:'mine',x:35,y:22},{type:'mine',x:35,y:1}],
      movingPlatforms:[],
      gravityZones:[
        {x:8,y:1,w:8,h:22,flip:true},
        {x:24,y:1,w:8,h:22,flip:true},
        {x:40,y:1,w:8,h:22,flip:true}
      ],
      hints:[{x:5,y:20,text:'Purple zones flip gravity! Walk in to float up.'}]
    };
  },
  // L12: Teleporters introduction
  _level12() {
    const map = this._openMap(50, 24);
    const tiles = this._parseMap(map);
    // Add walls blocking direct path
    for (let y = 1; y < 20; y++) tiles[y][20] = 1;
    for (let y = 5; y < 23; y++) tiles[y][35] = 1;
    return { tiles, width: 50, height: 24, start:{x:2,y:22}, exit:{x:47,y:22},
      collectibles:[{x:10,y:18},{x:25,y:10},{x:40,y:18},{x:45,y:8}],
      hazards:[], movingPlatforms:[],
      teleporters:[
        {x:18,y:20,destX:22,destY:20,color:'#aa00ff'},
        {x:22,y:20,destX:18,destY:20,color:'#aa00ff'},
        {x:33,y:20,destX:37,destY:20,color:'#00aaff'},
        {x:37,y:20,destX:33,destY:20,color:'#00aaff'}
      ],
      hints:[{x:4,y:20,text:'Step into portals to teleport through walls!'}]
    };
  },

  // L13: Keys and locked doors
  _level13() {
    const map = this._openMap(50, 24);
    const tiles = this._parseMap(map);
    for (let y = 1; y < 23; y++) tiles[y][30] = 1; // wall with door
    tiles[21][30] = 0; tiles[22][30] = 0; // door opening (will be filled by door)
    return { tiles, width: 50, height: 24, start:{x:2,y:22}, exit:{x:47,y:22},
      collectibles:[{x:10,y:20},{x:15,y:20},{x:25,y:20},{x:40,y:20},{x:45,y:20}],
      hazards:[{type:'mine',x:12,y:22},{type:'mine',x:22,y:22}],
      movingPlatforms:[],
      keys:[{x:5,y:20,id:'gold',color:'#ffdd00'}],
      doors:[{x:30,y:21,h:2,keyId:'gold',color:'#ffdd00'}],
      hints:[{x:4,y:20,text:'Find the key to unlock the door!'}]
    };
  },
  // L14: Lasers + moving platforms combo
  _level14() {
    const map = this._openMap(56, 24);
    return { tiles: this._parseMap(map), width: 56, height: 24, start:{x:2,y:22}, exit:{x:53,y:22},
      collectibles:[{x:12,y:18},{x:22,y:14},{x:32,y:18},{x:42,y:14},{x:50,y:10}],
      hazards:[
        {type:'laser',x1:10,y1:1,x2:10,y2:23,onTime:1.5,offTime:2,offset:0},
        {type:'laser',x1:20,y1:1,x2:20,y2:23,onTime:1.5,offTime:2,offset:1},
        {type:'laser',x1:30,y1:1,x2:30,y2:23,onTime:1.5,offTime:1.5,offset:0},
        {type:'laser',x1:40,y1:1,x2:40,y2:23,onTime:1.2,offTime:1.5,offset:0.5},
        {type:'laser',x1:48,y1:1,x2:48,y2:23,onTime:1,offTime:1.5,offset:0}
      ],
      movingPlatforms:[
        {x:12,y:18,w:3,h:1,axis:'x',speed:60,range:6},
        {x:32,y:16,w:3,h:1,axis:'x',speed:50,range:5}
      ],
      hints:[]
    };
  },
  // L15: Wind + mines gauntlet
  _level15() {
    const map = this._openMap(56, 24);
    return { tiles: this._parseMap(map), width: 56, height: 24, start:{x:2,y:22}, exit:{x:53,y:22},
      collectibles:[{x:14,y:8},{x:28,y:6},{x:42,y:8},{x:50,y:4}],
      hazards:[
        {type:'mine',x:8,y:22},{type:'mine',x:16,y:22},{type:'mine',x:24,y:22},
        {type:'mine',x:32,y:22},{type:'mine',x:40,y:22},{type:'mine',x:48,y:22}
      ],
      movingPlatforms:[],
      windZones:[
        {x:10,y:1,w:6,h:22,forceX:200,forceY:-300},
        {x:26,y:1,w:6,h:22,forceX:-200,forceY:-350},
        {x:42,y:1,w:6,h:22,forceX:0,forceY:-450}
      ],
      hints:[]
    };
  },
  // L16: Conveyor + lasers
  _level16() {
    const map = this._openMap(52, 24);
    return { tiles: this._parseMap(map), width: 52, height: 24, start:{x:2,y:22}, exit:{x:49,y:22},
      collectibles:[{x:10,y:20},{x:20,y:20},{x:30,y:20},{x:40,y:20}],
      hazards:[
        {type:'laser',x1:14,y1:1,x2:14,y2:23,onTime:1.5,offTime:1.5,offset:0},
        {type:'laser',x1:26,y1:1,x2:26,y2:23,onTime:1.5,offTime:1.5,offset:0.75},
        {type:'laser',x1:38,y1:1,x2:38,y2:23,onTime:1.2,offTime:1.5,offset:0},
        {type:'laser',x1:46,y1:1,x2:46,y2:23,onTime:1,offTime:1.2,offset:0.5}
      ],
      movingPlatforms:[],
      conveyors:[
        {x:3,y:22,w:10,speed:150},{x:16,y:22,w:8,speed:-130},
        {x:28,y:22,w:8,speed:160},{x:40,y:22,w:8,speed:-140}
      ],
      hints:[]
    };
  },

  // L17: Gravity zones + wall jumping
  _level17() {
    const map = this._openMap(50, 24);
    const tiles = this._parseMap(map);
    for (let y = 1; y < 23; y++) { tiles[y][16] = 1; tiles[y][32] = 1; }
    return { tiles, width: 50, height: 24, start:{x:2,y:22}, exit:{x:47,y:1},
      collectibles:[{x:8,y:4},{x:24,y:20},{x:24,y:4},{x:40,y:20},{x:40,y:4}],
      hazards:[], movingPlatforms:[],
      gravityZones:[{x:1,y:1,w:15,h:22,flip:true},{x:33,y:1,w:15,h:22,flip:true}],
      teleporters:[{x:14,y:2,destX:18,destY:20,color:'#aa00ff'},{x:18,y:20,destX:14,destY:2,color:'#aa00ff'},
                   {x:30,y:20,destX:34,destY:2,color:'#00aaff'},{x:34,y:2,destX:30,destY:20,color:'#00aaff'}],
      hints:[]
    };
  },
  // L18: Disappearing + mines
  _level18() {
    const map = this._openMap(56, 24);
    const tiles = this._parseMap(map);
    for (let x = 1; x < 5; x++) tiles[20][x] = 1;
    for (let x = 51; x < 55; x++) tiles[20][x] = 1;
    for (let x = 1; x < 55; x++) tiles[22][x] = 2;
    return { tiles, width: 56, height: 24, start:{x:2,y:19}, exit:{x:53,y:19},
      collectibles:[{x:12,y:17},{x:22,y:15},{x:32,y:17},{x:42,y:15},{x:50,y:11}],
      hazards:[{type:'mine',x:10,y:19},{type:'mine',x:20,y:19},{type:'mine',x:30,y:19},{type:'mine',x:40,y:19},{type:'mine',x:48,y:19}],
      movingPlatforms:[],
      disappearingPlatforms:[
        {x:6,y:20,w:3,onTime:1.8,offTime:1.2,offset:0},{x:11,y:20,w:3,onTime:1.8,offTime:1.2,offset:0.6},
        {x:16,y:20,w:3,onTime:1.8,offTime:1.2,offset:1.2},{x:21,y:20,w:3,onTime:1.8,offTime:1.2,offset:0},
        {x:26,y:20,w:3,onTime:1.8,offTime:1.2,offset:0.6},{x:31,y:20,w:3,onTime:1.8,offTime:1.2,offset:1.2},
        {x:36,y:20,w:3,onTime:1.8,offTime:1.2,offset:0},{x:41,y:20,w:3,onTime:1.8,offTime:1.2,offset:0.6},
        {x:46,y:20,w:3,onTime:1.8,offTime:1.2,offset:1.2}
      ],
      hints:[]
    };
  },
  // L19: Multi-key door puzzle
  _level19() {
    const map = this._openMap(56, 24);
    const tiles = this._parseMap(map);
    for (let y = 1; y < 23; y++) tiles[y][18] = 1;
    for (let y = 1; y < 23; y++) tiles[y][36] = 1;
    tiles[21][18] = 0; tiles[22][18] = 0;
    tiles[21][36] = 0; tiles[22][36] = 0;
    return { tiles, width: 56, height: 24, start:{x:2,y:22}, exit:{x:53,y:22},
      collectibles:[{x:8,y:20},{x:26,y:20},{x:44,y:20},{x:50,y:20}],
      hazards:[{type:'mine',x:10,y:22},{type:'mine',x:28,y:22},{type:'mine',x:44,y:22}],
      movingPlatforms:[],
      keys:[{x:14,y:20,id:'red',color:'#ff4444'},{x:32,y:20,id:'blue',color:'#4444ff'}],
      doors:[{x:18,y:21,h:2,keyId:'red',color:'#ff4444'},{x:36,y:21,h:2,keyId:'blue',color:'#4444ff'}],
      hints:[]
    };
  },
  // L20: Rising lava chase!
  _level20() {
    const map = this._openMap(30, 50);
    const tiles = this._parseMap(map);
    // Add platforms going up
    for (let i = 0; i < 12; i++) {
      const y = 47 - i * 4;
      const x = (i % 2 === 0) ? 3 : 20;
      for (let j = 0; j < 5; j++) tiles[y][x + j] = 1;
    }
    return { tiles, width: 30, height: 50, start:{x:5,y:48}, exit:{x:22,y:2},
      collectibles:[{x:22,y:44},{x:5,y:36},{x:22,y:28},{x:5,y:20},{x:22,y:12}],
      hazards:[], movingPlatforms:[],
      lava:{startY:49,speed:35,delay:2},
      hints:[{x:5,y:46,text:'LAVA RISING! Climb fast!'}]
    };
  },

  // L21: Gravity gauntlet — alternating zones
  _level21() {
    const map = this._openMap(60, 24);
    return { tiles: this._parseMap(map), width: 60, height: 24, start:{x:2,y:22}, exit:{x:57,y:1},
      collectibles:[{x:10,y:4},{x:20,y:20},{x:30,y:4},{x:40,y:20},{x:50,y:4},{x:56,y:10}],
      hazards:[{type:'mine',x:8,y:22},{type:'mine',x:18,y:1},{type:'mine',x:28,y:22},{type:'mine',x:38,y:1},{type:'mine',x:48,y:22}],
      movingPlatforms:[],
      gravityZones:[
        {x:6,y:1,w:8,h:22,flip:true},{x:16,y:1,w:8,h:22,flip:false},
        {x:26,y:1,w:8,h:22,flip:true},{x:36,y:1,w:8,h:22,flip:false},
        {x:46,y:1,w:8,h:22,flip:true}
      ],
      hints:[]
    };
  },
  // L22: Teleporter maze
  _level22() {
    const map = this._openMap(50, 24);
    const tiles = this._parseMap(map);
    for (let y = 1; y < 23; y++) { tiles[y][12] = 1; tiles[y][24] = 1; tiles[y][36] = 1; }
    tiles[21][12]=0;tiles[22][12]=0; tiles[21][24]=0;tiles[22][24]=0; tiles[21][36]=0;tiles[22][36]=0;
    return { tiles, width: 50, height: 24, start:{x:2,y:22}, exit:{x:47,y:22},
      collectibles:[{x:6,y:8},{x:18,y:8},{x:30,y:8},{x:42,y:8}],
      hazards:[{type:'mine',x:6,y:22},{type:'mine',x:18,y:22},{type:'mine',x:30,y:22},{type:'mine',x:42,y:22}],
      movingPlatforms:[],
      teleporters:[
        {x:10,y:20,destX:14,destY:20,color:'#ff00aa'},{x:14,y:20,destX:10,destY:20,color:'#ff00aa'},
        {x:22,y:20,destX:26,destY:20,color:'#00ffaa'},{x:26,y:20,destX:22,destY:20,color:'#00ffaa'},
        {x:34,y:20,destX:38,destY:20,color:'#aaff00'},{x:38,y:20,destX:34,destY:20,color:'#aaff00'}
      ],
      keys:[{x:6,y:4,id:'a',color:'#ff00aa'},{x:18,y:4,id:'b',color:'#00ffaa'},{x:30,y:4,id:'c',color:'#aaff00'}],
      doors:[{x:12,y:21,h:2,keyId:'a',color:'#ff00aa'},{x:24,y:21,h:2,keyId:'b',color:'#00ffaa'},{x:36,y:21,h:2,keyId:'c',color:'#aaff00'}],
      hints:[]
    };
  },
  // L23: Wind corridor with conveyors
  _level23() {
    const map = this._openMap(60, 24);
    return { tiles: this._parseMap(map), width: 60, height: 24, start:{x:2,y:22}, exit:{x:57,y:22},
      collectibles:[{x:12,y:8},{x:24,y:6},{x:36,y:8},{x:48,y:6},{x:54,y:14}],
      hazards:[{type:'mine',x:10,y:22},{type:'mine',x:22,y:22},{type:'mine',x:34,y:22},{type:'mine',x:46,y:22},{type:'mine',x:54,y:22}],
      movingPlatforms:[],
      windZones:[
        {x:8,y:1,w:6,h:22,forceX:300,forceY:-250},
        {x:20,y:1,w:6,h:22,forceX:-300,forceY:-250},
        {x:32,y:1,w:6,h:22,forceX:250,forceY:-300},
        {x:44,y:1,w:6,h:22,forceX:-250,forceY:-300}
      ],
      conveyors:[{x:3,y:22,w:6,speed:180},{x:15,y:22,w:6,speed:-160},{x:28,y:22,w:6,speed:180},{x:40,y:22,w:6,speed:-160},{x:50,y:22,w:6,speed:150}],
      hints:[]
    };
  },
  // L24: Disappearing + gravity flip
  _level24() {
    const map = this._openMap(56, 24);
    return { tiles: this._parseMap(map), width: 56, height: 24, start:{x:2,y:22}, exit:{x:53,y:1},
      collectibles:[{x:10,y:20},{x:20,y:4},{x:30,y:20},{x:40,y:4},{x:50,y:10}],
      hazards:[{type:'mine',x:14,y:22},{type:'mine',x:14,y:1},{type:'mine',x:34,y:22},{type:'mine',x:34,y:1}],
      movingPlatforms:[],
      gravityZones:[{x:16,y:1,w:10,h:22,flip:true},{x:36,y:1,w:10,h:22,flip:true}],
      disappearingPlatforms:[
        {x:6,y:20,w:4,onTime:2,offTime:1,offset:0},{x:12,y:4,w:4,onTime:2,offTime:1,offset:0.5},
        {x:26,y:20,w:4,onTime:2,offTime:1,offset:0},{x:32,y:4,w:4,onTime:2,offTime:1,offset:0.5},
        {x:46,y:12,w:4,onTime:2,offTime:1.5,offset:0}
      ],
      hints:[]
    };
  },

  // L25: Rising lava + teleporters
  _level25() {
    const map = this._openMap(36, 56);
    const tiles = this._parseMap(map);
    for (let i = 0; i < 14; i++) {
      const y = 53 - i * 4; const x = (i % 2 === 0) ? 3 : 24;
      for (let j = 0; j < 6; j++) if (x+j < 35) tiles[y][x + j] = 1;
    }
    return { tiles, width: 36, height: 56, start:{x:5,y:54}, exit:{x:28,y:2},
      collectibles:[{x:26,y:50},{x:5,y:42},{x:26,y:34},{x:5,y:26},{x:26,y:18},{x:5,y:10}],
      hazards:[], movingPlatforms:[],
      lava:{startY:55,speed:40,delay:1.5},
      teleporters:[{x:30,y:38,destX:3,destY:30,color:'#ff6600'},{x:3,y:30,destX:30,destY:38,color:'#ff6600'}],
      hints:[{x:5,y:52,text:'Lava rises! Climb and use portals!'}]
    };
  },
  // L26: All conveyors + all lasers + crumbling
  _level26() {
    const map = this._openMap(60, 24);
    return { tiles: this._parseMap(map), width: 60, height: 24, start:{x:2,y:22}, exit:{x:57,y:22},
      collectibles:[{x:12,y:18},{x:22,y:14},{x:32,y:18},{x:42,y:14},{x:52,y:18}],
      hazards:[
        {type:'laser',x1:10,y1:1,x2:10,y2:23,onTime:1.2,offTime:1.5,offset:0},
        {type:'laser',x1:20,y1:1,x2:20,y2:23,onTime:1,offTime:1.5,offset:0.5},
        {type:'laser',x1:30,y1:1,x2:30,y2:23,onTime:1,offTime:1.2,offset:0},
        {type:'laser',x1:40,y1:1,x2:40,y2:23,onTime:0.8,offTime:1.2,offset:0.4},
        {type:'laser',x1:50,y1:1,x2:50,y2:23,onTime:0.8,offTime:1,offset:0}
      ],
      movingPlatforms:[],
      conveyors:[{x:3,y:22,w:8,speed:200},{x:14,y:22,w:6,speed:-180},{x:24,y:22,w:6,speed:200},{x:34,y:22,w:6,speed:-180},{x:44,y:22,w:6,speed:200},{x:52,y:22,w:6,speed:-160}],
      crumblingPlatforms:[{x:12,y:18,w:3},{x:22,y:14,w:3},{x:34,y:16,w:3},{x:44,y:12,w:3}],
      hints:[]
    };
  },
  // L27: Gravity + wind + keys
  _level27() {
    const map = this._openMap(56, 24);
    const tiles = this._parseMap(map);
    for (let y = 1; y < 23; y++) tiles[y][28] = 1;
    tiles[21][28] = 0; tiles[22][28] = 0;
    return { tiles, width: 56, height: 24, start:{x:2,y:22}, exit:{x:53,y:1},
      collectibles:[{x:8,y:4},{x:20,y:20},{x:36,y:4},{x:48,y:20},{x:52,y:8}],
      hazards:[{type:'mine',x:12,y:22},{type:'mine',x:22,y:22},{type:'mine',x:40,y:22},{type:'mine',x:50,y:22}],
      movingPlatforms:[],
      gravityZones:[{x:1,y:1,w:12,h:22,flip:true},{x:30,y:1,w:12,h:22,flip:true}],
      windZones:[{x:14,y:1,w:12,h:22,forceX:0,forceY:-350},{x:44,y:1,w:10,h:22,forceX:0,forceY:-400}],
      keys:[{x:24,y:5,id:'gate',color:'#00ffdd'}],
      doors:[{x:28,y:21,h:2,keyId:'gate',color:'#00ffdd'}],
      hints:[]
    };
  },
  // L28: Disappearing + teleporters + mines gauntlet
  _level28() {
    const map = this._openMap(60, 24);
    const tiles = this._parseMap(map);
    for (let x = 1; x < 5; x++) tiles[20][x] = 1;
    for (let x = 55; x < 59; x++) tiles[20][x] = 1;
    for (let x = 1; x < 59; x++) tiles[22][x] = 2;
    return { tiles, width: 60, height: 24, start:{x:2,y:19}, exit:{x:57,y:19},
      collectibles:[{x:14,y:16},{x:26,y:14},{x:38,y:16},{x:50,y:14}],
      hazards:[{type:'mine',x:10,y:19},{type:'mine',x:20,y:19},{type:'mine',x:32,y:19},{type:'mine',x:44,y:19},{type:'mine',x:52,y:19}],
      movingPlatforms:[],
      disappearingPlatforms:[
        {x:6,y:20,w:3,onTime:1.5,offTime:1,offset:0},{x:11,y:20,w:3,onTime:1.5,offTime:1,offset:0.5},
        {x:16,y:20,w:3,onTime:1.5,offTime:1,offset:1},{x:21,y:20,w:3,onTime:1.5,offTime:1,offset:0},
        {x:26,y:20,w:3,onTime:1.5,offTime:1,offset:0.5},{x:31,y:20,w:3,onTime:1.5,offTime:1,offset:1},
        {x:36,y:20,w:3,onTime:1.5,offTime:1,offset:0},{x:41,y:20,w:3,onTime:1.5,offTime:1,offset:0.5},
        {x:46,y:20,w:3,onTime:1.5,offTime:1,offset:1},{x:51,y:20,w:3,onTime:1.5,offTime:1,offset:0}
      ],
      teleporters:[{x:24,y:16,destX:38,destY:16,color:'#ff00ff'},{x:38,y:16,destX:24,destY:16,color:'#ff00ff'}],
      hints:[]
    };
  },

  // L29: Everything combined — the crucible
  _level29() {
    const map = this._openMap(64, 24);
    return { tiles: this._parseMap(map), width: 64, height: 24, start:{x:2,y:22}, exit:{x:61,y:22},
      collectibles:[{x:10,y:16},{x:20,y:8},{x:32,y:16},{x:44,y:8},{x:56,y:16},{x:58,y:6}],
      hazards:[
        {type:'mine',x:8,y:22},{type:'mine',x:18,y:22},{type:'mine',x:28,y:22},{type:'mine',x:38,y:22},{type:'mine',x:48,y:22},{type:'mine',x:56,y:22},
        {type:'laser',x1:14,y1:1,x2:14,y2:23,onTime:1,offTime:1.2,offset:0},
        {type:'laser',x1:26,y1:1,x2:26,y2:23,onTime:1,offTime:1,offset:0.5},
        {type:'laser',x1:38,y1:1,x2:38,y2:23,onTime:0.8,offTime:1,offset:0},
        {type:'laser',x1:50,y1:1,x2:50,y2:23,onTime:0.8,offTime:0.8,offset:0.4}
      ],
      movingPlatforms:[{x:16,y:18,w:3,h:1,axis:'x',speed:70,range:5},{x:40,y:16,w:3,h:1,axis:'x',speed:80,range:5}],
      gravityZones:[{x:20,y:1,w:6,h:22,flip:true},{x:44,y:1,w:6,h:22,flip:true}],
      windZones:[{x:30,y:1,w:6,h:22,forceX:0,forceY:-400}],
      conveyors:[{x:3,y:22,w:6,speed:200},{x:54,y:22,w:6,speed:-200}],
      disappearingPlatforms:[{x:10,y:18,w:3,onTime:1.5,offTime:1,offset:0},{x:52,y:18,w:3,onTime:1.5,offTime:1,offset:0.5}],
      hints:[]
    };
  },
  // L30: FINAL LEVEL — Rising lava + all mechanics
  _level30() {
    const map = this._openMap(40, 64);
    const tiles = this._parseMap(map);
    // Staggered platforms climbing up
    for (let i = 0; i < 16; i++) {
      const y = 61 - i * 4; const x = (i % 3 === 0) ? 3 : (i % 3 === 1) ? 16 : 28;
      for (let j = 0; j < 5; j++) if (x+j < 39) tiles[y][x + j] = 1;
    }
    return { tiles, width: 40, height: 64, start:{x:5,y:62}, exit:{x:30,y:2},
      collectibles:[{x:18,y:58},{x:30,y:50},{x:5,y:42},{x:18,y:34},{x:30,y:26},{x:5,y:18},{x:18,y:10},{x:30,y:6},{x:35,y:3}],
      hazards:[
        {type:'mine',x:10,y:61},{type:'mine',x:22,y:57},{type:'mine',x:8,y:49},
        {type:'mine',x:24,y:41},{type:'mine',x:10,y:33},{type:'mine',x:24,y:25},
        {type:'laser',x1:15,y1:44,x2:15,y2:52,onTime:1.2,offTime:1.5,offset:0},
        {type:'laser',x1:25,y1:28,x2:25,y2:36,onTime:1,offTime:1.2,offset:0.5},
        {type:'laser',x1:10,y1:12,x2:10,y2:20,onTime:0.8,offTime:1,offset:0}
      ],
      movingPlatforms:[{x:12,y:45,w:3,h:1,axis:'x',speed:60,range:8},{x:20,y:21,w:3,h:1,axis:'x',speed:70,range:8}],
      lava:{startY:63,speed:28,delay:3},
      gravityZones:[{x:1,y:14,w:14,h:8,flip:true}],
      windZones:[{x:26,y:30,w:8,h:10,forceX:0,forceY:-350}],
      teleporters:[{x:35,y:40,destX:3,destY:24,color:'#ff6600'},{x:3,y:24,destX:35,destY:40,color:'#ff6600'}],
      keys:[{x:5,y:6,id:'final',color:'#ffd700'}],
      doors:[{x:30,y:2,h:2,keyId:'final',color:'#ffd700'}],
      hints:[{x:5,y:60,text:'THE FINAL CHALLENGE. Escape the void!'}]
    };
  }
};
