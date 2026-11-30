// Versioning:: MAJOR.MINOR.PATCH
// Tenser minfify commnad: npx terser script.js -o script.min.js --compress --mangle


const log = {
    log: (message) => {
        // Production: console logging disabled for security
        // Uncomment below for development only:
        // console.log(`[${new Date().toLocaleTimeString()}] ${message}`); 
    }
};

// Game State
let money = 0;
let clickPower = 0.01;
let last_known_click_time = 0;
let totalClicks = 0; // Total number of clicks made by the player
let buyMode = '1';
const playerSettings = {
  sound: true,
  particles: true,
  compactNumbers: true
};

// Purchase Count
let buyCount = 0; // Number of CPS upgrades purchased
let fastClickerCount = 0; // Number of Fast Auto Clicker upgrades purchased
let printerCount = 0; // Number of Printer upgrades purchased
let grannyCount = 0; // Number of Granny's Wet Mattress upgrades purchased
let farmCount = 0; // Number of Farm upgrades purchased

// Updgrades
let cps = 0; // clicks per second (Value)
let cps_display = 0; // clicks per second (Display)
let dps_display = 0; // dollars per second (Display)

// Upgrade Costs
let clickerupgradeCost = 0.1;
let fastClickerUpgradeCost = 1;
let printerUpgradeCost = 35;
let grannyUpgradeCost = 200;
let farmUpgradeCost = 500;

// Elements
const moneyDisplay = document.getElementById('money-display');
const clickBtn = document.getElementById('click-btn');
const cpsUpgradeCostSpan = document.getElementById('cps-upgrade-cost');
const upgradeQuantitySpan = document.getElementById('cps-upgrade-quantity'); // Added for upgrade quantity
const fastQuantitySpan = document.getElementById('fast-upgrade-quantity');
const printerQuantitySpan = document.getElementById('printer-upgrade-quantity');
const grannyQuantitySpan = document.getElementById('granny-upgrade-quantity');
const farmQuantitySpan = document.getElementById('farm-upgrade-quantity');
const randomBonus = document.getElementById('random-bonus');

// Hidden Upgrade Button
const revealUpgradeBtn = document.getElementById('reveal-upgrade-btn');


// Upgrades
const cpsUpgradeBtn = document.getElementById('cps-upgrade');
const fastClickerUpgradeBtn = document.getElementById('fast-clicker-upgrade');
const fastClickerUpgradeCostSpan = document.getElementById('fast-clicker-upgrade-cost');
const printerUpgradeCostSpan = document.getElementById('printer-upgrade-cost');
const cpsDisplay = document.getElementById('cps-display');
const dpsDisplay = document.getElementById('dps-display');
const grannyUpgradeBtn = document.getElementById('granny-upgrade');
const grannyUpgradeCostSpan = document.getElementById('granny-upgrade-cost');
const farmUpgradeBtn = document.getElementById('farm-upgrade');
const farmUpgradeCostSpan = document.getElementById('farm-upgrade-cost');



const loadSaveBtn = document.getElementById('load-save-btn');
const alertBox = document.getElementById('alert');
const autosaveAlertBox = document.getElementById('autosave-alert');
const clickSound = new Audio('sounds/$$.mp3');
const printerUpgradeBtn = document.getElementById('printer-upgrade');
const coinDiv = document.getElementById('coin-container');

// Load Save Button Logic
loadSaveBtn.addEventListener('click', loadGame);

// Achievements
const achievements = {
  'first_click': {
    name: 'First Click',
    description: 'Make your first click.',
    unlocked: false,
    condition: () => money >= 0.01
  },
  'first_dollar': {
    name: 'First Dollar',
    description: 'Earn your first dollar.',
    unlocked: false,
    condition: () => money >= 1
  },
  'millionaire': {
    name: 'Millionaire Row',
    description: 'Reach $1,000,000.',
    unlocked: false,
    condition: () => money >= 1000000
  },
  'CEO': {
    name: 'S&P 500 CEO',
    description: 'Reached average CEO wealth.',
    unlocked: false,
    condition: () => dps_display >= 0.6
  },
  'footballer_cr7': {
    name: 'Cristiano Ronaldo',
    description: 'Reached CR7 wealth.',
    unlocked: false,
    condition: () => dps_display >= 7.75
  },
  'taylor_swift': {
    name: 'Taylor Swift',
    description: 'Reached Taylor Swift wealth.',
    unlocked: false,
    condition: () => dps_display >= 15.9
  },
  'Jensen_huang': {
    name: 'Jensen Huang',
    description: 'Reached Jensen Huang wealth.',
    unlocked: false,
    condition: () => dps_display >= 485.2
  },
  'Daddy_Bezoz': {
    name: 'Daddy Bezos',
    description: 'Reached Jeff Bezos wealth.',
    unlocked: false,
    condition: () => dps_display >= 920
  },
  'Musk': {
    name: 'Elon Musk',
    description: 'Reached Elon Musk wealth.',
    unlocked: false,
    condition: () => dps_display >= 2750
  }
}

// function to initialize achievements
function initializeAchievements() {
  const grid = document.getElementById('achievements-grid');
  // clear the grid
  grid.innerHTML = '';

  // create achievement elements
  for (const key in achievements) {
    const achievement = achievements[key];
    const el = document.createElement('div');
    el.id = 'achievement-' + key;
    el.classList.add('achievement');
    if (achievement.unlocked) {
      el.classList.add('unlocked');
    }

    el.innerHTML = `
      <div class="achievement-title">${achievement.name}</div>
      <div class="achievement-description">${achievement.description}</div>
    `;
    grid.appendChild(el);
  }
}

// Function to unlock the achievement
function unlockAchievement(key) {
  if (achievements[key] && !achievements[key].unlocked) {
    achievements[key].unlocked = true;

    const achievementEl = document.getElementById('achievement-' + key);
    if (achievementEl) {
        achievementEl.classList.add('unlocked');
    }
    
    // Show achievement unlocked message
    alertBox.textContent = `Achievement Unlocked: ${achievements[key].name}`;
    alertBox.classList.remove('hidden');
    setTimeout(() => {
        alertBox.classList.add('hidden');
    }, 3000);
  }
}

// Function to check all achievement conditions
function checkAchievements() {
  if (totalClicks >= 1) {
    unlockAchievement('first_click');
  }
  if (money >= 1) {
    unlockAchievement('first_dollar');
  }
  if (money >= 1000000) {
    unlockAchievement('millionaire');
  }
  if (dps_display >= 0.6) {
    unlockAchievement('CEO');
  }
  if (dps_display >= 7.75) {
    unlockAchievement('footballer_cr7');
  }
  if (dps_display >= 15.9) {
    unlockAchievement('taylor_swift');
  }
  if (dps_display >= 485.2) {
    unlockAchievement('Jensen_huang');
  }
  if (dps_display >= 920) {
    unlockAchievement('Daddy_Bezoz');
  }
  if (dps_display >= 2750) {
    unlockAchievement('Musk');
  }
}

// upgrades
const upgrades = [
  {
    element: cpsUpgradeBtn,
    revealCondition: () => money >= 0.1,
    revealed: false
  },
  {
    element: fastClickerUpgradeBtn,
    revealCondition: () => money >= 1,
    revealed: false
  },
  {
    element: printerUpgradeBtn,
    revealCondition: () => money >= 35,
    revealed: false 
  },
  {
    element: grannyUpgradeBtn,
    revealCondition: () => money >= 200,
    revealed: false
  },
  {
    element: farmUpgradeBtn,
    revealCondition: () => money >= 500,
    revealed: false
  }
];  

function checkAndRevealUpgrades() {
    let nextUpgradeFound = false;

    // First, fully reveal any upgrades that meet their conditions
    for (const upgrade of upgrades) {
        if (upgrade.revealed) continue; // Skip if already revealed

        if (upgrade.revealCondition()) {
            upgrade.element.classList.remove('hidden', 'locked'); // Make it fully visible
            upgrade.revealed = true;
        }
    }

    // Now, find the *next* un-revealed upgrade and show it as locked
    for (const upgrade of upgrades) {
        if (!upgrade.revealed) {
            if (!nextUpgradeFound) {
                // This is the next upgrade to be unlocked
                upgrade.element.classList.remove('hidden');
                upgrade.element.classList.add('locked');
                nextUpgradeFound = true;
            } else {
                // Any subsequent upgrades should remain completely hidden
                upgrade.element.classList.add('hidden');
                upgrade.element.classList.remove('locked');
            }
        }
    }
}

// Make it rain 
function rain() {
  for(let i=0; i<30; i++) {
    setTimeout(() => {
      const coin = document.createElement('div');
      coin.className = 'coin';
      coin.style.left = Math.random() * 100 + 'vw';
      coin.style.animationDuration = (Math.random() * 1 + 1) + 's';
      document.getElementById('coin-container').appendChild(coin);
      setTimeout(() => coin.remove(), 2000);
    }, i * 50);
  }
}

// Random bonus event state
const bonusEventConfig = {
  minDelayMs: 300000, // 5 minutes
  maxDelayMs: 3000000, // 50 minutes
  displayMs: 9000,
  iconSizePx: 80,
  paddingPx: 12
};

let bonusTimeoutId = null;
let bonusHideTimeoutId = null;
let activeBonusKey = null;
let bonusVisible = false;

function getRandomBonusKey() {
  const keys = Object.keys(bonus_events);
  if (keys.length === 0) return null;
  const index = Math.floor(Math.random() * keys.length);
  return keys[index];
}

function getRandomDelay(minMs, maxMs) {
  return Math.floor(Math.random() * (maxMs - minMs + 1)) + minMs;
}

function positionBonus() {
  const maxX = Math.max(0, window.innerWidth - bonusEventConfig.iconSizePx - bonusEventConfig.paddingPx);
  const maxY = Math.max(0, window.innerHeight - bonusEventConfig.iconSizePx - bonusEventConfig.paddingPx);
  const x = Math.floor(Math.random() * maxX) + bonusEventConfig.paddingPx;
  const y = Math.floor(Math.random() * maxY) + bonusEventConfig.paddingPx;
  randomBonus.style.left = `${x}px`;
  randomBonus.style.top = `${y}px`;
}

function showBonusEvent() {
  if (bonusVisible) return;
  activeBonusKey = getRandomBonusKey();
  if (!activeBonusKey) return;

  positionBonus();
  randomBonus.classList.remove('hidden');
  bonusVisible = true;

  if (bonusHideTimeoutId) {
    clearTimeout(bonusHideTimeoutId);
  }
  bonusHideTimeoutId = setTimeout(() => {
    hideBonusEvent();
  }, bonusEventConfig.displayMs);
}

function hideBonusEvent() {
  if (!bonusVisible) return;
  bonusVisible = false;
  activeBonusKey = null;
  randomBonus.classList.add('hidden');
  scheduleNextBonusEvent();
}

function scheduleNextBonusEvent() {
  if (bonusTimeoutId) {
    clearTimeout(bonusTimeoutId);
  }
  const delay = getRandomDelay(bonusEventConfig.minDelayMs, bonusEventConfig.maxDelayMs);
  bonusTimeoutId = setTimeout(showBonusEvent, delay);
}

// List of all possible bonus events
const bonus_events = {
  'cps_upgrade': {
    name: 'Double Click Power!',
    description: 'Increase your clicks per second.',
    unlocked: false,
    effect: () => {
      clickPower *= 2; // Double click power for 30 seconds
      updateUI();
      setTimeout(() => {
        clickPower /= 2; // Revert back after 30 seconds
        updateUI();
      }, 30000);
    }
  },
  'money_bonus': {
    name: 'Money Bonus!',
    description: 'Get a random amount of money between $10 and $100.',
    unlocked: false,
    effect: () => {
      const bonusAmount = Math.random() * 90 + 10; // Random amount between 10 and 100
      money += bonusAmount;
      updateUI();
    }
  },
}

// Load Save function
function loadGame(showMessage = true) {
  const savedData = localStorage.getItem('moneyClickerSave') || sessionStorage.getItem('moneyClickerSave');
  if (!savedData) {
    if (showMessage) displayLoadSaveMessage('No save data found');
    return false;
  }

  try {
    const saved = JSON.parse(savedData);
    money = Number.isFinite(saved.money) ? Math.max(0, saved.money) : 0;
    clickPower = Number.isFinite(saved.clickPower) ? Math.max(0.01, saved.clickPower) : 0.01;
    cps = Number.isFinite(saved.cps) ? Math.max(0, saved.cps) : 0;
    cps_display = Number.isFinite(saved.cps_display) ? saved.cps_display : cps;
    totalClicks = Number.isFinite(saved.totalClicks) ? saved.totalClicks : 0;

    clickerupgradeCost = Number.isFinite(saved.clickerupgradeCost) ? saved.clickerupgradeCost : 0.1;
    fastClickerUpgradeCost = Number.isFinite(saved.fastClickerUpgradeCost) ? saved.fastClickerUpgradeCost : 1;
    printerUpgradeCost = Number.isFinite(saved.printerUpgradeCost) ? saved.printerUpgradeCost : 35;
    grannyUpgradeCost = Number.isFinite(saved.grannyUpgradeCost) ? saved.grannyUpgradeCost : 200;
    farmUpgradeCost = Number.isFinite(saved.farmUpgradeCost) ? saved.farmUpgradeCost : 500;

    buyCount = saved.buyCount || 0;
    fastClickerCount = saved.fastClickerCount || 0;
    printerCount = saved.printerCount || 0;
    grannyCount = saved.grannyCount || 0;
    farmCount = saved.farmCount || 0;

    Object.keys(saved.achievements || {}).forEach(key => {
      if (achievements[key]) achievements[key].unlocked = Boolean(saved.achievements[key]);
    });
    Object.assign(playerSettings, saved.settings || {});

    const elapsed = saved.savedAt
      ? Math.max(0, Math.min(12 * 60 * 60, (Date.now() - saved.savedAt) / 1000))
      : 0;
    const offline = cps * clickPower * elapsed;
    if (offline >= 0.01) {
      money += offline;
      const summary = document.getElementById('offline-summary');
      if (summary) {
        summary.textContent = `Welcome back! You earned ${formatMoney(offline)} while away.`;
        summary.classList.remove('hidden');
        setTimeout(() => summary.classList.add('hidden'), 7000);
      }
    }

    initializeAchievements();
    applyPlayerSettings();
    updateUI();
    if (showMessage) displayLoadSaveMessage('Game Loaded Successfully!');
    return true;
  } catch (error) {
    localStorage.removeItem('moneyClickerSave');
    sessionStorage.removeItem('moneyClickerSave');
    if (showMessage) displayLoadSaveMessage('Save could not be read. Starting a new game.');
    return false;
  }
};

// Message showing loaded save
function displayLoadSaveMessage(message = 'Game Loaded Successfully!') {
  alertBox.textContent = message;
  alertBox.classList.remove('hidden');
  setTimeout(() => {
    alertBox.classList.add('hidden');
  }, 3000);
}

// alert when game saved
function displayMessage() {
 alert("Game Successfully Saved!");
}

// play sound
function playClickSound() {
  if (!playerSettings.sound) return;
  clickSound.currentTime = 0;
  clickSound.play().catch(() => {});
}

// Auto save every 2 minutes
function autoSave() {
  const autoSave = {
    money: money,
    clickPower: clickPower,
    cps: cps,
    cps_display: cps_display,
    totalClicks: totalClicks,
    clickerupgradeCost: clickerupgradeCost,
    fastClickerUpgradeCost: fastClickerUpgradeCost,
    printerUpgradeCost: printerUpgradeCost,
    grannyUpgradeCost: grannyUpgradeCost,
    farmUpgradeCost: farmUpgradeCost,
    buyCount: buyCount,
    fastClickerCount: fastClickerCount,
    printerCount: printerCount,
    grannyCount: grannyCount,
    farmCount: farmCount
  };
  localStorage.setItem('moneyClickerSave', JSON.stringify(autoSave));
  sessionStorage.setItem('moneyClickerSave', JSON.stringify(autoSave));
  autosaveAlertBox.classList.remove('hidden');
  setTimeout(() => {
    autosaveAlertBox.classList.add('hidden');
  }, 3000);
}

// Save Game function
function saveGame(showMessage = false) {
  const data = {
    money, clickPower, cps, cps_display, dps_display, totalClicks,
    clickerupgradeCost, fastClickerUpgradeCost, printerUpgradeCost, grannyUpgradeCost, farmUpgradeCost,
    buyCount, fastClickerCount, printerCount, grannyCount, farmCount,
    achievements: collectSaveAchievementState(), settings: playerSettings, savedAt: Date.now()
  };
  const serialized = JSON.stringify(data);
  localStorage.setItem('moneyClickerSave', serialized);
  sessionStorage.setItem('moneyClickerSave', serialized);
  if (showMessage) {
    autosaveAlertBox.textContent = 'Game Saved!';
    autosaveAlertBox.classList.remove('hidden');
    setTimeout(() => autosaveAlertBox.classList.add('hidden'), 3000);
  }
};

autoSave = function() {
  saveGame(false);
  autosaveAlertBox.classList.remove('hidden');
  setTimeout(() => autosaveAlertBox.classList.add('hidden'), 3000);
};

// Player-experience enhancements
function formatMoney(value) {
  const amount = Math.max(0, Number(value) || 0);
  if (!playerSettings.compactNumbers) {
    return '$' + amount.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  }
  if (amount >= 1e12) return '$' + (amount / 1e12).toFixed(2).replace(/\.?0+$/, '') + 'T';
  if (amount >= 1e9) return '$' + (amount / 1e9).toFixed(2).replace(/\.?0+$/, '') + 'B';
  if (amount >= 1e6) return '$' + (amount / 1e6).toFixed(2).replace(/\.?0+$/, '') + 'M';
  if (amount >= 1e3) return '$' + (amount / 1e3).toFixed(2).replace(/\.?0+$/, '') + 'K';
  return '$' + amount.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

function applyPlayerSettings() {
  const soundToggle = document.getElementById('sound-toggle');
  const particlesToggle = document.getElementById('particles-toggle');
  const compactToggle = document.getElementById('compact-toggle');
  if (soundToggle) soundToggle.checked = playerSettings.sound;
  if (particlesToggle) particlesToggle.checked = playerSettings.particles;
  if (compactToggle) compactToggle.checked = playerSettings.compactNumbers;
  coinDiv && (coinDiv.style.display = playerSettings.particles ? '' : 'none');
}

function collectSaveAchievementState() {
  const state = {};
  Object.keys(achievements).forEach(key => state[key] = achievements[key].unlocked);
  return state;
}

// Safer random-bonus multiplier
let bonusMultiplierExpiresAt = 0;
let bonusBaseClickPower = clickPower;
bonus_events.cps_upgrade.effect = () => {
  if (bonusMultiplierExpiresAt <= Date.now()) bonusBaseClickPower = clickPower;
  clickPower = bonusBaseClickPower * 2;
  bonusMultiplierExpiresAt = Date.now() + 30000;
  updateUI();
  setTimeout(() => {
    if (Date.now() >= bonusMultiplierExpiresAt) {
      clickPower = bonusBaseClickPower;
      updateUI();
    }
  }, 30050);
};

const handleBonusActivation = () => {
  randomBonus.click();
};
randomBonus.addEventListener('keydown', event => {
  if (event.key === 'Enter' || event.key === ' ') {
    event.preventDefault();
    handleBonusActivation();
  }
});

// Use particle setting to reduce effects on weaker devices
const originalRain = rain;
rain = function() {
  if (!playerSettings.particles) return;
  for (let i = 0; i < 12; i++) {
    setTimeout(() => {
      const coin = document.createElement('div');
      coin.className = 'coin';
      coin.style.left = Math.random() * 100 + 'vw';
      coin.style.animationDuration = (Math.random() * 0.8 + 0.8) + 's';
      coinDiv.appendChild(coin);
      setTimeout(() => coin.remove(), 1600);
    }, i * 70);
  }
};

// Manual and automatic save/load connections
const manualSaveButton = document.getElementById('save-btn');
if (manualSaveButton) manualSaveButton.addEventListener('click', () => saveGame(true));
window.addEventListener('beforeunload', () => saveGame(false));

// Apply compact UI, load save, and keep the existing loop alive safely
applyPlayerSettings();
loadGame(false);
initializeAchievements();
updateUI();

// Click Button - Play Sound
clickBtn.addEventListener('click', (e) => {
  money += clickPower;
  totalClicks += 1; // Increment total clicks
  moneyDisplay.innerText = money.toLocaleString();
  
  const moneyBag = document.querySelector('#dollar');
  // Remove animation so it can restart
  moneyBag.classList.remove('pop');

  // Force browser to reset animation
  void moneyBag.offsetWidth;

  // Re-add animation
  moneyBag.classList.add('pop');
  playClickSound(); // Play sound on click
  rain();
  checkAchievements();
  createFloatingText(e.clientX, e.clientY, `+$${clickPower.toFixed(2)}`);
});

randomBonus.addEventListener('click', () => {
  if (!bonusVisible || !activeBonusKey) return;
  const bonus = bonus_events[activeBonusKey];
  if (bonus && typeof bonus.effect === 'function') {
    bonus.effect();
    alertBox.textContent = `${bonus.name} Activated!`;
    alertBox.classList.remove('hidden');
    setTimeout(() => {
      alertBox.classList.add('hidden');
    }, 2500);
  }
  hideBonusEvent();
});

function createFloatingText(x, y, text) {
    const el = document.createElement('div');
    el.className = 'floating-text';
    el.innerText = text;
    el.style.left = `${x}px`;
    el.style.top = `${y}px`;
    document.body.appendChild(el);
    
    // Remove after animation
    setTimeout(() => {
        el.remove();
    }, 1000); // Matches CSS animation duration
}

// CPS Upgrade Logic
cpsUpgradeBtn.addEventListener('click', () => {
    if (money >= clickerupgradeCost) {
      money -= clickerupgradeCost;
      cps += 1; // Increase CPS by 1
      buyCount += 1; // Increment purchase count
      clickPower += 0.01; // Increase click power
      moneyDisplay.innerText = money.toLocaleString();
      clickerupgradeCost *= 5; // Increase cost
      
      // Update displays
      cpsDisplay.textContent = cps_display += 1;
      dpsDisplay.textContent = `$${(cps_display * clickPower).toFixed(2)}`;
      upgradeQuantitySpan.textContent = "x" + buyCount; // Update quantity display

      updateUI();
    }
});

// fast Clicker Upgrade Logic
fastClickerUpgradeBtn.addEventListener('click', () => {
    if (money >= fastClickerUpgradeCost) {
      money -= fastClickerUpgradeCost;
      cps += 3; // Increase CPS by 2
      fastClickerCount += 1; // Increment purchase count
      clickPower += 0.03; // Increase click power
      moneyDisplay.innerText = money.toLocaleString();
      fastClickerUpgradeCost *= 3; // Increase cost
      
      // Update displays
      cpsDisplay.textContent = cps_display += 3;
      dpsDisplay.textContent = `$${(cps_display * clickPower).toFixed(2)}`;
      fastQuantitySpan.textContent = "x" + fastClickerCount; // Update quantity display

      updateUI();
    }
});

// Printer Upgrade Logic
printerUpgradeBtn.addEventListener('click', () => {
    if (money >= printerUpgradeCost) {
      money -= printerUpgradeCost;
      cps += 10; // Increase CPS by 10
      printerCount += 1; // Increment purchase count
      // clickPower += 0.1; // Increase click power
      moneyDisplay.innerText = money.toLocaleString();
      printerUpgradeCost *= 2; // Increase cost

      // Update displays
      cpsDisplay.textContent = cps_display += 10;
      dpsDisplay.textContent = `$${(cps_display * clickPower).toFixed(2)}`;
      printerQuantitySpan.textContent = "x" + printerCount; // Update quantity display

      updateUI();
      }
    }
  );

// Granny Upgrade Logic
grannyUpgradeBtn.addEventListener('click', () => {
    if (money >= grannyUpgradeCost) {
      money -= grannyUpgradeCost;
      cps += 50; // Increase CPS by 50
      grannyCount += 1; // Increment purchase count
      // clickPower += 0.5; // Increase click power
      moneyDisplay.innerText = money.toLocaleString();
      grannyUpgradeCost *= 2; // Increase cost

      // Update displays
      cpsDisplay.textContent = cps_display += 50;
      dpsDisplay.textContent = `$${(cps_display * clickPower).toFixed(2)}`;
      grannyQuantitySpan.textContent = "x" + grannyCount; // Update quantity display

      updateUI();
      }
    }
  );

// Farm Upgrade Logic
farmUpgradeBtn.addEventListener('click', () => {
    if (money >= farmUpgradeCost) {
      money -= farmUpgradeCost;
      cps += 100; // Increase CPS by 50
      farmCount += 1; // Increment purchase count
      // clickPower += 0.5; // Increase click power
      moneyDisplay.innerText = money.toLocaleString();
      farmUpgradeCost *= 2; // Increase cost

      // Update displays
      cpsDisplay.textContent = cps_display += 100;
      dpsDisplay.textContent = `$${(cps_display * clickPower).toFixed(2)}`;
      farmQuantitySpan.textContent = "x" + farmCount; // Update quantity display
      updateUI();
      }
    }
  );

// Re-work for money increase using time
function gameRun() {
  money += (Date.now())
}

function dynamicLoop() {
  updateUI();
  setTimeout(dynamicLoop, 250);
}
dynamicLoop();

setInterval(function() {
  autoSave();
}, 120000); // 120,000 milliseconds = 2 minutes


// Functions
const originalUpdateUI = updateUI;
updateUI = function() {
  originalUpdateUI();
  moneyDisplay.textContent = formatMoney(money).replace(/^\$/, '');
};

function updateUI() {
  checkAndRevealUpgrades();
  checkAchievements();
  const now = Date.now();
  const deltaTime = (now - last_known_click_time) / 1000; // in seconds
  last_known_click_time = now;

  // increease based on time passed
  const moneyEarned = (cps * clickPower) * deltaTime;
  money += moneyEarned;

  // Getting the current cps
  cpsDisplay.textContent = cps_display;
  moneyDisplay.textContent = money.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

  // Show current auto-clicker cost
  cpsUpgradeCostSpan.textContent = clickerupgradeCost.toLocaleString('en-US', { minimumFractionDigits: 1, maximumFractionDigits: 2 });
  fastClickerUpgradeCostSpan.textContent = fastClickerUpgradeCost.toLocaleString('en-US', { minimumFractionDigits: 1, maximumFractionDigits: 2 });
  printerUpgradeCostSpan.textContent = printerUpgradeCost.toLocaleString('en-US', { minimumFractionDigits: 1, maximumFractionDigits: 2 });
  grannyUpgradeCostSpan.textContent = grannyUpgradeCost.toLocaleString('en-US', { minimumFractionDigits: 1, maximumFractionDigits: 2 });
  farmUpgradeCostSpan.textContent = farmUpgradeCost.toLocaleString('en-US', { minimumFractionDigits: 1, maximumFractionDigits: 2 });
  dps_display = cps_display * clickPower;
  dpsDisplay.textContent = `$${dps_display.toFixed(2)}`;

  // Helper to manage visibility and state
  const manageUpgradeBtn = (btn, cost, baseCost) => {
    // Visibility is now handled entirely by checkAndRevealUpgrades()
    // We only handle enabled/disabled state here

    // Toggle disabled class
    if (money < cost) {
        btn.classList.add('disabled');
        btn.disabled = true;
    } else {
        btn.classList.remove('disabled');
        btn.disabled = false;
    }
  };

  manageUpgradeBtn(cpsUpgradeBtn, clickerupgradeCost, 0.1);
  manageUpgradeBtn(fastClickerUpgradeBtn, fastClickerUpgradeCost, 1);
  manageUpgradeBtn(printerUpgradeBtn, printerUpgradeCost, 35);
  manageUpgradeBtn(grannyUpgradeBtn, grannyUpgradeCost, 200);
  manageUpgradeBtn(farmUpgradeBtn, farmUpgradeCost, 500);
}

// Complete player-experience setup
initializeAchievements();
updateUI();
scheduleNextBonusEvent();

let purchaseInProgress = false;
document.querySelectorAll('.buy-mode').forEach(button => {
  button.addEventListener('click', () => {
    buyMode = button.dataset.buyMode;
    document.querySelectorAll('.buy-mode').forEach(item => item.classList.remove('active'));
    button.classList.add('active');
  });
});

[cpsUpgradeBtn, fastClickerUpgradeBtn, printerUpgradeBtn, grannyUpgradeBtn, farmUpgradeBtn].forEach(button => {
  button.addEventListener('click', () => {
    if (purchaseInProgress || buyMode === '1') return;
    purchaseInProgress = true;
    if (buyMode === '10') {
      for (let i = 0; i < 9; i++) button.click();
    } else {
      for (let i = 0; i < 1000; i++) {
        if (button.disabled) break;
        button.click();
      }
    }
    purchaseInProgress = false;
  });
});

const settingsBtnFinal = document.getElementById('settings-btn');
const settingsPanelFinal = document.getElementById('settings-panel');
if (settingsBtnFinal && settingsPanelFinal) {
  settingsBtnFinal.addEventListener('click', () => {
    const opening = settingsPanelFinal.classList.contains('hidden');
    settingsPanelFinal.classList.toggle('hidden');
    settingsBtnFinal.setAttribute('aria-expanded', String(opening));
  });
}

['sound-toggle', 'particles-toggle', 'compact-toggle'].forEach(id => {
  const toggle = document.getElementById(id);
  if (!toggle) return;
  toggle.addEventListener('change', () => {
    playerSettings.sound = document.getElementById('sound-toggle').checked;
    playerSettings.particles = document.getElementById('particles-toggle').checked;
    playerSettings.compactNumbers = document.getElementById('compact-toggle').checked;
    applyPlayerSettings();
    saveGame(false);
  });
});

loadGame = function(showMessage = true) {
  const raw = localStorage.getItem('moneyClickerSave') || sessionStorage.getItem('moneyClickerSave');
  if (!raw) {
    if (showMessage) displayLoadSaveMessage('No save data found');
    return false;
  }
  try {
    const saved = JSON.parse(raw);
    money = Number.isFinite(saved.money) ? Math.max(0, saved.money) : 0;
    clickPower = Number.isFinite(saved.clickPower) ? saved.clickPower : 0.01;
    cps = Number.isFinite(saved.cps) ? saved.cps : 0;
    cps_display = Number.isFinite(saved.cps_display) ? saved.cps_display : cps;
    totalClicks = Number.isFinite(saved.totalClicks) ? saved.totalClicks : 0;
    clickerupgradeCost = Number.isFinite(saved.clickerupgradeCost) ? saved.clickerupgradeCost : 0.1;
    fastClickerUpgradeCost = Number.isFinite(saved.fastClickerUpgradeCost) ? saved.fastClickerUpgradeCost : 1;
    printerUpgradeCost = Number.isFinite(saved.printerUpgradeCost) ? saved.printerUpgradeCost : 35;
    grannyUpgradeCost = Number.isFinite(saved.grannyUpgradeCost) ? saved.grannyUpgradeCost : 200;
    farmUpgradeCost = Number.isFinite(saved.farmUpgradeCost) ? saved.farmUpgradeCost : 500;
    buyCount = saved.buyCount || 0;
    fastClickerCount = saved.fastClickerCount || 0;
    printerCount = saved.printerCount || 0;
    grannyCount = saved.grannyCount || 0;
    farmCount = saved.farmCount || 0;

    Object.keys(saved.achievements || {}).forEach(key => {
      if (achievements[key]) achievements[key].unlocked = Boolean(saved.achievements[key]);
    });
    Object.assign(playerSettings, saved.settings || {});

    const elapsed = saved.savedAt
      ? Math.max(0, Math.min(12 * 60 * 60, (Date.now() - saved.savedAt) / 1000))
      : 0;
    const offline = cps * clickPower * elapsed;
    if (offline >= 0.01) {
      money += offline;
      const summary = document.getElementById('offline-summary');
      summary.textContent = `Welcome back! You earned ${formatMoney(offline)} while away.`;
      summary.classList.remove('hidden');
      setTimeout(() => summary.classList.add('hidden'), 7000);
    }

    initializeAchievements();
    applyPlayerSettings();
    updateUI();
    if (showMessage) displayLoadSaveMessage('Game Loaded Successfully!');
    return true;
  } catch (error) {
    localStorage.removeItem('moneyClickerSave');
    sessionStorage.removeItem('moneyClickerSave');
    if (showMessage) displayLoadSaveMessage('Save could not be read. Starting a new game.');
    return false;
  }
};

saveGame = function(showMessage = false) {
  const achievementSave = {};
  Object.keys(achievements).forEach(key => achievementSave[key] = Boolean(achievements[key].unlocked));
  const data = {
    money, clickPower, cps, cps_display, dps_display, totalClicks,
    clickerupgradeCost, fastClickerUpgradeCost, printerUpgradeCost, grannyUpgradeCost, farmUpgradeCost,
    buyCount, fastClickerCount, printerCount, grannyCount, farmCount,
    achievements: achievementSave, settings: playerSettings, savedAt: Date.now()
  };
  const serialized = JSON.stringify(data);
  localStorage.setItem('moneyClickerSave', serialized);
  sessionStorage.setItem('moneyClickerSave', serialized);
  if (showMessage) {
    autosaveAlertBox.textContent = 'Game Saved!';
    autosaveAlertBox.classList.remove('hidden');
    setTimeout(() => autosaveAlertBox.classList.add('hidden'), 3000);
  }
};

playClickSound = function() {
  if (!playerSettings.sound) return;
  clickSound.currentTime = 0;
  clickSound.play().catch(() => {});
};

applyPlayerSettings();
loadGame(false);