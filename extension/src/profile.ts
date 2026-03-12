export {};

// profile.ts - Logic for managing user personal data
const saveBtn = document.getElementById('save-btn') as HTMLButtonElement;
const closeBtn = document.getElementById('close-btn') as HTMLButtonElement;
const statusSpan = document.getElementById('save-status') as HTMLElement;

const fields = [
  'gender', 'ethnicity', 'veteranStatus', 'disabilityStatus', 'militaryStatus',
  'dateOfBirth', 'linkedin', 'github', 'portfolio', 'noticePeriod',
  'authorizationToWork', 'currentSalary', 'expectedSalary', 'openToRelocation',
  'languages', 'gpa', 'drivingLicense', 'securityClearance'
];

// Load existing data
chrome.storage.local.get(['userProfileData'], (result) => {
  const data = result.userProfileData || {};
  fields.forEach(field => {
    const el = document.getElementById(field) as HTMLInputElement | HTMLSelectElement;
    if (el && data[field]) {
      if (Array.isArray(data[field])) {
        el.value = data[field].join(', ');
      } else {
        el.value = data[field];
      }
    }
  });
});

saveBtn.addEventListener('click', async () => {
  const data: any = {};
  fields.forEach(field => {
    const el = document.getElementById(field) as HTMLInputElement | HTMLSelectElement;
    if (el) {
      if (field === 'languages') {
        data[field] = el.value.split(',').map(s => s.trim()).filter(s => s);
      } else {
        data[field] = el.value;
      }
    }
  });

  await chrome.storage.local.set({ userProfileData: data });
  statusSpan.textContent = "Saved successfully!";
  setTimeout(() => {
    statusSpan.textContent = "";
  }, 3000);
});

closeBtn.addEventListener('click', () => {
  window.close();
});
