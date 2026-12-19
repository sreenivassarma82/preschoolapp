 'use strict';
const TeacherProfile=(()=>{
 const ROLE='little-wings-device-profile',PIN='little-wings-admin-pin',PASSWORD='little-wings-admin-password',SESSION='little-wings-admin-session';
 let entryLogin=false,startupConnecting=false;
 const atLogin=()=>entryLogin;
 const parse=key=>{try{return JSON.parse(localStorage.getItem(key)||'null')}catch{return null}};
 const teacher=()=>entryLogin||localStorage.getItem(ROLE)==='teacher'||(!!savedPassword()&&!authenticated());
 const legacyPassword=()=>parse(PASSWORD);
 function sharedPassword(){try{return data?.adminAccess||null}catch{return parse('little-ledger-v1')?.adminAccess||null}}
 const savedPassword=()=>sharedPassword()||legacyPassword();
 function validateAccess(d){const c=d?.adminAccess;if(c===undefined)return;if(!c||c.version!==1||c.name!=='Deepti Sarma'||c.algorithm!=='PBKDF2-SHA256'||c.iterations!==210000||Object.keys(c).some(key=>!['version','name','algorithm','iterations','salt','hash'].includes(key))||typeof c.salt!=='string'||!c.salt||c.salt.length>100||typeof c.hash!=='string'||!/^[a-f0-9]{64}$/.test(c.hash))throw Error('Invalid shared administrator credential. Load a valid ledger backup.');}
 const authenticated=()=>{const c=savedPassword();return !!c&&sessionStorage.getItem(SESSION)===c.hash;};
 function ready(){return OneDrive.enabled()?cloudLoaded:!!folder;}
 const emptyLedger=d=>!['students','payments','staff','staffEntries','attendance','expenses','eventCollections','performance'].some(k=>d[k]?.length);
 if(new URLSearchParams(location.search).get('profile')==='teacher')localStorage.setItem(ROLE,'teacher');
 async function digest(value){return Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(value)))).map(x=>x.toString(16).padStart(2,'0')).join('');}
 async function passwordHash(password,salt){const key=await crypto.subtle.importKey('raw',new TextEncoder().encode(password),'PBKDF2',false,['deriveBits']);return Array.from(new Uint8Array(await crypto.subtle.deriveBits({name:'PBKDF2',salt:new TextEncoder().encode(salt),iterations:210000,hash:'SHA-256'},key,256))).map(x=>x.toString(16).padStart(2,'0')).join('');}
 function prepareCommit(before,next,options){if(before.adminAccess&&!options.adminCredentialUpdate){if(teacher()&&JSON.stringify(before.adminAccess)!==JSON.stringify(next.adminAccess))throw Error('Teacher profile cannot change administrator credentials.');next.adminAccess=structuredClone(before.adminAccess);}if(!options.adminCredentialUpdate)return;if(teacher()||(!authenticated()&&!(emptyLedger(before)&&!savedPassword())))throw Error('Sign in as administrator before updating the shared password.');validateAccess(next);const records=d=>JSON.stringify(Object.fromEntries(Object.entries(d).filter(([key])=>!['adminAccess','revision','activities'].includes(key))));if(records(before)!==records(next))throw Error('Password synchronization cannot change student or financial records.');}
 async function persistShared(verifier){if(!ready())throw Error('Connect and load the shared OneDrive ledger before synchronizing the administrator password.');const next=clone();next.adminAccess={version:1,name:'Deepti Sarma',algorithm:'PBKDF2-SHA256',iterations:210000,salt:verifier.salt,hash:verifier.hash};let failure;const ok=await commit(next,{adminCredentialUpdate:true,quiet:true,event:{action:'Administrator password synchronized',subject:'Deepti Sarma',details:'Shared password verifier saved; password not recorded.',year:''},onError:e=>{failure=e}});if(!ok)throw failure||Error('Administrator password synchronization failed. Reload the ledger and retry.');sessionStorage.setItem(SESSION,verifier.hash);localStorage.setItem(ROLE,'admin');}
 async function setPassword(password,confirmation){if(teacher()&&!(entryLogin&&ready()&&emptyLedger(data)&&!savedPassword()))throw Error('Sign in as administrator before setting a password.');if(password.length<10)throw Error('Use at least 10 characters.');if(password!==confirmation)throw Error('Passwords do not match.');if(OneDrive.enabled()&&!cloudLoaded)throw Error('Load the shared ledger first.');if(sharedPassword()&&!ready())throw Error('Reconnect the shared ledger before changing its password.');const salt=crypto.randomUUID(),hash=await passwordHash(password,salt),credential={name:'Deepti Sarma',salt,hash},priorEntry=entryLogin,priorRole=localStorage.getItem(ROLE);entryLogin=false;localStorage.setItem(ROLE,'admin');try{if(ready())await persistShared(credential);else{localStorage.setItem(PASSWORD,JSON.stringify(credential));sessionStorage.setItem(SESSION,hash);}localStorage.removeItem(PIN);}catch(error){entryLogin=priorEntry;if(priorRole===null)localStorage.removeItem(ROLE);else localStorage.setItem(ROLE,priorRole);throw error;}}
 async function authenticate(password){if(OneDrive.enabled()&&!cloudLoaded)throw Error('Connect / reload the shared ledger before administrator login.');const shared=sharedPassword(),saved=shared||legacyPassword(),priorRole=localStorage.getItem(ROLE),priorSession=sessionStorage.getItem(SESSION),priorEntry=entryLogin;if(saved){if(await passwordHash(password,saved.salt)!==saved.hash)throw Error('Incorrect administrator password.');sessionStorage.setItem(SESSION,saved.hash);}else{const old=parse(PIN);if(!old||await digest(old.salt+password)!==old.hash)throw Error('The shared administrator password is not linked yet. On the original device, sign in with the existing password and connect the shared ledger.');}entryLogin=false;localStorage.setItem(ROLE,'admin');try{if(!shared&&saved&&ready())await persistShared(saved);}catch(error){entryLogin=priorEntry;if(priorRole===null)localStorage.removeItem(ROLE);else localStorage.setItem(ROLE,priorRole);if(priorSession===null)sessionStorage.removeItem(SESSION);else sessionStorage.setItem(SESSION,priorSession);throw error;}tab='home';}
 function loginDialog(setup){const d=$('#adminLoginDialog'),form=$('#adminLoginForm'),message=$('#adminLoginMessage');$('#adminLoginTitle').textContent=setup?'Set shared password · Deepti Sarma':'Administrator login · Deepti Sarma';$('#adminPasswordConfirmLabel').hidden=!setup;form.elements.password.value='';form.elements.confirmPassword.value='';form.elements.password.autocomplete=setup?'new-password':'current-password';form.elements.confirmPassword.required=setup;message.textContent=!setup&&!sharedPassword()&&legacyPassword()?'Enter your existing password. Once the shared ledger is connected, this password will be linked for all devices.':'';form.onsubmit=async e=>{e.preventDefault();const button=$('#adminLoginSubmit');button.disabled=true;message.textContent='Checking administrator login…';try{if((busy&&!backgroundSyncSaving)||recordSavesPending>0||admissionSaving||collectionSaving||cancellationSaving||collectionEditSaving)throw Error('A record save is in progress. Wait for it to finish, then retry administrator login.');if(OneDrive.config.clientId&&(OneDrive.enabled()||OneDrive.config.folderId)&&!cloudLoaded){await connectForLogin();if(!cloudLoaded)throw Error('Connect the remembered OneDrive ledger before administrator login.');}if(!setup&&ready()&&!savedPassword()&&emptyLedger(data)){loginDialog(true);return;}if(setup)await setPassword(form.elements.password.value,form.elements.confirmPassword.value);else await authenticate(form.elements.password.value);d.close();form.reset();render();notice(sharedPassword()?'Signed in as Deepti Sarma. The administrator password is shared with this ledger.':'Signed in as Deepti Sarma. Connect the ledger, then synchronize this existing password for other devices.');}catch(error){message.textContent=error.message;}finally{button.disabled=false;}};$('#adminLoginCancel').onclick=()=>d.close();$('#adminLoginConnect').onclick=()=>connectForLogin();if(!d.open)d.showModal();connectionStatus();}
 async function switchProfile(){try{if(entryLogin||(teacher()&&savedPassword())){loginDialog(ready()&&!savedPassword()&&emptyLedger(data));connectionStatus();return;}if((busy&&!backgroundSyncSaving)||recordSavesPending>0||admissionSaving||collectionSaving||cancellationSaving||collectionEditSaving)return notice('Wait for the current save to finish.');if(teacher()){if(!savedPassword()&&!parse(PIN)){if(!ready())return connectLedger();return notice('Use the original device to link Deepti Sarma’s existing password to this ledger. Do not create another password.');}loginDialog(false);connectionStatus();return;}if(OneDrive.enabled()&&!cloudLoaded)return connectLedger();if(!savedPassword()){if(!ready())return connectLedger();if(!emptyLedger(data))return notice('The shared password is not linked yet. On the original device, sign in with the existing password and use Sync existing password.');loginDialog(true);return;}for(const id of ['editor','paymentDialog','cloudFolderPicker','excelExportDialog','admissionCancellationDialog','studentPaymentsDialog','collectionEditDialog'])if($('#'+id)?.open)$('#'+id).close();sessionStorage.removeItem(SESSION);localStorage.setItem(ROLE,'teacher');tab='performance';performanceStudent='';render();notice('Teacher profile: Student Performance only.');}catch(error){notice(error.message);}}
 async function connectLedger(){try{if(busy||admissionSaving||collectionSaving||cancellationSaving||collectionEditSaving)throw Error('Wait for the current save to finish.');if(OneDrive.config.clientId){if(!OneDrive.signedIn())await OneDrive.restoreSession();if(!OneDrive.signedIn())return await OneDrive.login();if(OneDrive.config.folderId)OneDrive.setEnabled(true);if(OneDrive.enabled())return await loadCloud(true);return await openCloudFolderPicker();}storageDialog();}catch(error){notice(error.message);}}
 function storageDialog(){const d=$('#profileStorageDialog'),form=$('#profileStorageForm'),message=$('#profileStorageMessage'),c=OneDrive.config;let imported=null;for(const key of ['clientId','tenant','path'])form.elements[key].value=c[key]||'';message.textContent='Use the same OneDrive ledger as the original device. Connection settings contain no administrator password.';$('#profileStorageFile').onchange=async e=>{try{const file=e.target.files?.[0];if(!file)return;const settings=JSON.parse(await file.text());if(settings.type!=='little-wings-connection')throw Error('Choose the connection settings JSON exported from the original device.');imported=settings;for(const key of ['clientId','tenant','path'])form.elements[key].value=settings[key]||'';message.textContent='Connection settings loaded. Continue to sign in to Microsoft.';}catch(error){message.textContent=error.message;}};form.onsubmit=async e=>{e.preventDefault();try{const clientId=form.elements.clientId.value.trim(),tenant=form.elements.tenant.value,path=form.elements.path.value.trim(),ref=imported&&imported.clientId===clientId&&imported.tenant===tenant&&imported.path===path?imported:null;OneDrive.saveConfig({clientId,tenant,path,enabled:!!(ref?.folderId&&ref?.driveId),...(ref?.folderId?{folderId:ref.folderId,driveId:ref.driveId}:{})});cloudLoaded=false;cloudRevision=null;d.close();if(!OneDrive.signedIn())await OneDrive.login();else if(OneDrive.enabled())await loadCloud(true);else await openCloudFolderPicker();}catch(error){message.textContent=error.message;if(!d.open)d.showModal();}};$('#profileStorageCancel').onclick=()=>d.close();d.showModal();}
 function connectionStatus(message=''){const node=$('#adminConnectionStatus');if(node)node.textContent=message||(cloudLoaded?'OneDrive connected to the remembered ledger.':folder?'Remembered local folder connected.':OneDrive.config.clientId?'OneDrive is not connected. Reconnect the remembered folder below.':'Configure OneDrive using Connect / reload ledger.');}
 function beginStartup(){entryLogin=true;localStorage.setItem(ROLE,'locked');sessionStorage.removeItem(SESSION);}
 async function startup(){startupConnecting=true;loginDialog(false);connectionStatus('Connecting to your remembered OneDrive ledger…');try{await startupStoragePromise;if(ready()&&!savedPassword()&&emptyLedger(data))loginDialog(true);connectionStatus(cloudLoaded||folder?'':$('#notice')?.textContent||'Reconnect the remembered OneDrive ledger below.');}catch(error){connectionStatus(error.message);}finally{startupConnecting=false;}}
 let loginConnection=null;
 async function connectForLogin(){if(loginConnection)return loginConnection;connectionStatus('Reconnecting to the remembered OneDrive ledger…');loginConnection=(async()=>{try{if(startupConnecting){await startupStoragePromise;if(ready()){connectionStatus();return;}}await connectLedger();connectionStatus(cloudLoaded||folder?'':$('#notice')?.textContent||'OneDrive is not connected. Retry the remembered connection.');if(ready()&&!savedPassword()&&emptyLedger(data))loginDialog(true);}catch(error){connectionStatus(error.message);}finally{loginConnection=null;}})();return loginConnection;}
 function refresh(){const t=teacher();if(t&&$('#collectionEditDialog')?.open)$('#collectionEditDialog').close();if(t&&$('#studentPaymentsDialog')?.open)$('#studentPaymentsDialog').close();if(t)adminAllBranches=false;if(t&&tab!=='performance')tab='performance';for(const id of ['add','export']){const node=$('#'+id);if(node)node.hidden=t;}const button=$('#switchProfile');if(button){button.textContent=t?'Administrator login':savedPassword()?'Teacher login / Lock admin':'Administrator login';button.onclick=switchProfile;}const connect=$('#profileConnect');if(connect)connect.onclick=connectLedger;const sync=$('#syncAdminPassword');if(sync){sync.hidden=t||!!sharedPassword()||!legacyPassword();sync.onclick=()=>{if(!ready())return connectLedger();loginDialog(false);};}const subtitle=document.querySelector('.app-subtitle');if(subtitle)subtitle.textContent=entryLogin?'Administrator sign-in · Deepti Sarma':t?'Teacher · Student Performance':'Administrator · Deepti Sarma';}
 function check(before,next,options){if(!teacher()&&before.adminAccess&&!authenticated())throw Error('Sign in as administrator.');if(!teacher())return;if(options.reset||options.clearLogs)throw Error('Teacher profile can edit Student Performance only.');const ignore=new Set(['performance','activities','revision']);for(const key of new Set([...Object.keys(before),...Object.keys(next)]))if(!ignore.has(key)&&JSON.stringify(before[key])!==JSON.stringify(next[key]))throw Error('Teacher profile can edit Student Performance only.');for(const old of before.performance)if(!next.performance.some(p=>p.id===old.id))throw Error('Only an administrator can delete performance records.');for(const row of next.performance){const old=before.performance.find(p=>p.id===row.id),student=before.students.find(s=>s.id===row.studentId);if(!student)throw Error('Student not found.');if(old){for(const k of ['studentId','branchId','year','class','term'])if(row[k]!==old[k])throw Error('Performance assignment cannot be changed.');}else if(row.branchId!==student.branchId||row.year!==student.year||row.class!==student.class)throw Error('Invalid performance assignment.');}}

 if(typeof window.addEventListener==='function')window.addEventListener('storage',e=>{if([ROLE,'little-ledger-v1'].includes(e.key))render();});
 return{teacher,atLogin,beginStartup,startup,switchProfile,refresh,check,setPassword,authenticate,passwordHash,validateAccess,prepareCommit,connectLedger};
})();

### OneDrive photos and faster saves (r105)

Student photos are stored once in immutable `preschool-photo-*.json` bundles beside `preschool-records.json`. The first save prepares existing photos; subsequent collections upload the smaller ledger and only new photos. Keep the whole folder together when moving or restoring cloud files. Refresh all devices to r105 or later before continuing; older versions cannot read separated photo references. Browser recovery copies and downloaded JSON backups still contain the complete photos. Missing photo bundles stop cloud loading with a visible error rather than discarding photos.

Automatic activity-only OneDrive uploads are deferred. Pending activities remain on the device and synchronize with the next record save or the explicit Sync pending activity button in Activity history.

### Incremental OneDrive storage (r106)

The OneDrive root `preschool-records.json` is now a small atomic index. Records are divided into immutable `preschool-part-*.json` files. Only changed groups are uploaded; a collection typically updates one payment group and one activity group, followed by a conditional index save. Settings changes update the index. Unchanged admissions, staff, attendance and earlier history groups are reused.

The first save converts existing storage once and may take longer. Refresh every device to r106 or later before using the shared folder; earlier builds cannot read the new index format. Keep the entire OneDrive ledger folder together, including all `preschool-part-*` and `preschool-photo-*` files. Do not delete these files manually. Use the app's Download JSON backup to obtain a complete, portable ledger; the root index alone is not a backup. Folder/browser storage and Excel exports remain self-contained.

Parts are staged before the root index is changed. The root uses If-Match, so a failed upload never exposes a partially updated ledger and another device's changes cannot be overwritten silently. Interrupted index saves are checked before retrying. Old unreferenced parts are retained for safety; this release does not automatically delete them.


### Named logins (r114)

Startup offers Administrator (Deepti Sarma, using the existing password) or Teacher. Admin → Users & passwords grants access to active teaching staff from Staff master, changes access, resets passwords, and deletes login accounts without deleting staff records. Only enabled teachers are listed at sign-in. Teachers can view/edit Student Performance only. Both roles remain remembered on the device until signed out, subject to access or password changes and available browser storage. Teacher Login / Admin login signs out the current user before switching.

Activity history captures the signed-in name, user ID and role when an action occurs, including queued events synchronized after a switch. Existing activity entries are preserved. Passwords are stored as salted PBKDF2 verifiers, never in audit text. Update all devices to this version to use named logins. These are app-level controls on a trusted device; direct OneDrive access remains governed by Microsoft folder sharing and requires a server for tamper-resistant field-level enforcement.

### Delete selected student payments (r118)

In Students → Student collections, select a branch and apply academic-year, class, student, month, collection-head or payment-method filters. Tick receipts individually or use the header checkbox to select all shown, then choose Delete selected. The confirmation lists the selected count, total amount and receipt details. The same controls and individual Delete buttons are available in a student's past-payment popup; that popup intentionally shows all dates for the selected admission. Changing the list filters clears selections. Teachers, ALL-branch views and archived branches cannot delete payments.

School fees, Annual day and Picnic collections can be deleted together in one save. Dues and reports are recalculated, while admissions remain intact. Deleted receipts remain individually recoverable under Activity history → Deleted records. Failed saves retain the selection; retrying an unchanged deletion reuses its recovery IDs to recognize an earlier completed upload.

### Login designations (r119)

Login roles are Administrator, Director, Principal, Branch Head and Faculty. Staff name dropdowns show only active, enabled accounts of the selected designation. Helpers and other types cannot be granted login access. The administrator manages these accounts under Users & passwords.

Deepti Sarma is the Director and existing Administrator. Selecting her under Director uses the same saved administrator password and management privileges. She is not offered as a duplicate staff login. Other granted staff accounts retain Student Performance permissions. Existing account/password data and the backward-compatible internal Teacher permission group are preserved; displayed designations and new audit roles come from Staff master. Refresh all devices to r119 to use the role-specific dropdowns.

### Android installation recovery (r120)

Use `install.html` for installation before signing into the ledger. It shares the existing manifest ID, start URL, service-worker scope and origin. No ledger, app credentials or Microsoft connection settings are reset. The main app provides Installation help when Android has not provided a native installation prompt.

Samsung Internet is detected separately from its Chrome-engine user-agent token. The app button directs users to an explicit Chrome intent rather than requesting a Samsung-native package. The public installation link is stripped of OAuth query parameters and fragments. Browser details and a manual copy-link fallback support diagnosis. Installation prompt acceptance is not treated as successful installation; only the browser's `appinstalled` event reports completion.

The installation page links to Chrome on Google Play and describes Chrome's `chrome://webapks` Update action for already-installed packages. Browser-only records require a JSON backup before switching browsers; OneDrive records stay in their configured folder. The page does not disable Play Protect, clear browser data, change app identity, supply an APK, or claim to set an Android target SDK through the web manifest. Android package generation/update remains controlled by the browser/provider and cannot be verified remotely on a user's phone.

References: https://developers.google.com/android/play-protect/warning-dev-guidance ; https://chromium.googlesource.com/chromium/src/+/HEAD/components/webapps/docs/android_architecture.md ; https://web.dev/articles/manifest-updates ; reported Samsung issue https://github.com/SamsungInternet/support/issues/123 .


### r121 — performance class filters and staff preview

Performance includes a class selector and class-name search. Signed-in staff can preview a saved assessment after all assessed marks are complete; observations and remarks remain optional. PDF/Excel download and marksheet printing are administrator-only. Staff browser printing shows a restriction notice; screenshots cannot be prevented.

Validation: 66 runnable Node suites passed. Document suites requiring the unavailable original logo and visual browser checks could not run in this workspace.

### r122 — default assessment term

Student performance starts with Term I from April through December, and Term II from January through March, using the device date. Manual term selection remains available.

### r123 — quarter-point marks

New or edited performance marks and subject maxima use multiples of 0.25. Existing ledger records remain loadable without rounding or rewriting saved marks.

### r124 — reset performance when switching users

Sign-out and successful login clear the selected performance student, class/search/status filters and reset the assessment to its date-based default. Administrators still land on Home; opening Performance shows the roster. Navigation from a previous login cannot restore the previous user's form. Branch and academic-year selections remain available.

### r125 — independent class filters

Each tab remembers its own class selection. A class chosen in Performance no longer narrows Student Collections or Admissions. Collections includes a visible Class selector and Clear resets it to ALL classes. Branch and academic year remain top-level selectors. Filters and reports use the active tab’s class.

### r125 — independent class filters

Each tab remembers its own class filter, with All classes on first entry (subject masters retain a required class). Student Collections includes its own visible class selector, synchronized with the top class selector; Clear collection filters resets it to All classes. Branch and academic-year selectors remain shared. User switching clears remembered tab class filters. Validation: 66 runnable suites, including performance-to-collections isolation and collection class selection/clear.

### r126 — connection progress and faster photo loading

Startup/login and remembered-ledger reload show a persistent status with stages, record/photo counts, elapsed seconds, readiness, or a retryable failure. Repeated connection/reload actions share ongoing operations. Photo bundles now use the existing bounded four-worker pool rather than serial downloads; all photos are still loaded and validated before the cloud ledger becomes ready. No storage-format changes.

Validation: synthetic held requests verify progress, duplicate-read coalescing, error/recovery and no premature ready status; eight photo bundles load in two batches of four and reconstruct correctly. Actual Microsoft service timing depends on the account and service.

### r127 — simpler connection status

Connection status shows Loading (12s), then Ready to use (12s), with elapsed time frozen at completion. Technical stage/count details are omitted from this status. Connection errors use short plain-language messages; sign-in/reconnect prompts remain when access is required. Login and connection regression checks passed.

### r128 — faster repeat startup

An IndexedDB device cache retains immutable record parts and photo bundles across app restarts. Each connection still authenticates and downloads the current OneDrive index before reconstructing and validating the ledger; changed references are downloaded and obsolete cache files for that scope are removed. Cache entries are isolated by Microsoft app, tenant, drive and folder. Unavailable/over-quota storage falls back to downloading. Cached data never bypasses a failed cloud access check. The remembered-folder path avoids an extra folder lookup; a missing ledger still checks the folder to distinguish missing access.

Ten seconds is the target for repeat startup, not a guaranteed deadline or a timer that marks incomplete data ready. The first successful load populates the cache and can take longer. The Loading / Ready to use status and bracketed time are retained. Synthetic tests verify zero part/photo downloads on an unchanged restart, one changed-part download after a new index, scope isolation, rejected access and cache failure recovery. Live Microsoft timings have not been measured here.

### r129 — Juveli rent subhead spelling

The standard Juveli rent subhead is Juveli shop 7&8. Normalization corrects the old standard spelling in saved and deleted expenses, including the historical combined electricity subhead, while preserving record IDs, amounts and custom master items.

### r130 — Nursery and Playgroup subjects

Hindi is excluded from default and existing effective subject setups for Nursery and Playgroup across branches and academic years. New assessments use the filtered setup. Junior and Senior KG retain Hindi. Saved assessments keep their original subject/maxima snapshots and marks. Saving a new Nursery/Playgroup setup with Hindi shows a clear validation message.

### r131 — larger marksheet text

Marksheet PDF text grows by two physical points, including the address footer, without changing the A4 page dimensions. Remarks wrap against the enlarged font and the layout still fits one PDF page. The on-screen preview and Excel font settings also increase by two points; Excel logo and blank-row spacing are tightened to preserve its A4 print setup. Certificate typography is unchanged.

Validation: PDF canvas checks compare the normal page against the prior renderer for a two-point increase, verify a single A4 page and retained content for normal and long reports, and inspect Excel font/print XML. Browser visual testing remains unavailable because Chromium cannot launch in the execution sandbox.

### r132 — student attendance

Students → Attendance is available to administrators and enabled teacher logins. Select a branch, academic year, class and date, then save the daily register. Weekdays default to bold blue P; A is bold red and H is bold dark green. Weekends start unmarked. Defaults are labelled unsaved until Save attendance succeeds. Saved statuses override defaults, and cancelled/not-yet-admitted students are excluded as of the selected date. Student lists remain alphabetical.

Admin → Student holidays maintains dated holidays for all or selected branches/classes in the academic year. New/unsaved attendance automatically defaults to H on those dates; existing saved entries are retained for manual correction. Teachers can edit performance and student attendance, but cannot change holidays, financial/staff data, delete attendance or manage users. Attendance changes use the signed-in name in Activity history. Administrators can download the selected daily class register in Excel; unsaved defaults are never reported as saved attendance. Attendance and holiday arrays travel in the normal partitioned OneDrive ledger and full backups, with student/branch delete-and-restore support. All devices should refresh to r132 before using the new module.

Validation includes weekday/weekend/holiday defaults, enrollment and branch/class/year boundaries, teacher edits and denied permissions, named audit history, duplicate/date guards, failed cloud-save retry with drafts retained, student/branch cascade recovery and Excel isolation.

### r133 — weekend defaults and admission summaries

Saturdays and Sundays automatically appear as Weekly off for students (WO) and active staff, from enrollment/joining onward. Automatic weekends do not require bulk ledger writes. Saved attendance overrides the default; the administrator can record staff work/absence on weekends. Staff monthly totals, all-branch totals and Excel exports include automatic weekends up to today with explicit saved overrides taking priority. Both weekend days start selected in the staff bulk weekly-off form.

Student admission details now contain an Attendance summary followed by a Fees collection summary. Attendance is limited to the academic year, enrollment date, today and the day before cancellation. Present, Absent, Holiday, Weekly off and unmarked weekdays are separate; attendance percentage is P/(P+A), with no assumed present counts for unsaved weekdays. The fee section shows applicable school fees, discount, net fees, school collections, dues and credit, with Annual day/Picnic amounts separate and total receipts for this admission. These read-only sections refresh after saves without replacing the admission draft.

### r134 — initialize missing attendance through today

Admin → School holidays includes Prepare attendance through today and a reviewed Save action. This applies to all branches/student academic years and all staff records, including inactive staff. Student ranges begin at admission (academic-year start when admission date is missing), stop before cancellation, and stay within the academic year. Staff ranges begin at joining and end at the cutoff. Existing saved rows, IDs, statuses and notes are preserved exactly. Missing working days become P/Present, weekends WO/Weekly off and school holidays H/Holiday. Preparation only displays counts; nothing is written until the administrator saves. A failed save retains the same reviewed IDs for retry. Repeating the update adds only newly missing days.

School holidays now apply to every student class and all staff in the selected branch scope. New holidays default to All branches. Legacy class-specific holiday rows are treated as common school holidays without rewriting saved attendance. Shared staff follow global holidays and have a single daily record. Every staff record joined by the selected date, including inactive staff, is available for manual administrator attendance updates. Bulk initialization logs one named aggregate action rather than thousands of per-day events; normal manual updates continue to log individually.

This environment has no access to the user device’s OneDrive session. Publishing adds the administrator action; the administrator must run it in the connected app to update the shared ledger. Tests cover byte-identical preservation, working/weekend/holiday rules across classes and staff types, inactive/shared staff, enrollment/cancellation/future bounds, idempotence, non-writing review, stable-ID timeout retry, exact-change validation and role enforcement.

Attendance cloud parts are grouped by date using the existing eight-bucket format, so class/day updates touch one attendance part instead of rewriting the full historical register. A 2,000-student-entry/200-staff-entry synthetic check verifies single-part changes and reconstruction.

### r135 — attendance exclusions and half days

Deepti Sarma (case/whitespace-normalized name) is excluded from staff attendance entry, monthly lists, attendance exports, bulk weekly-off selection and missing-attendance initialization. Her staff master, access, payroll and already-saved attendance are retained.

Staff working days default to P — Present, with A, HD, H and WO labels and the matching bold student colours. Existing staff status strings remain unchanged in storage for compatibility. HD — Half day is available to students as well, shown in bold red. Admission attendance summaries include HD and calculate (P + 0.5×HD)/(P + A + HD), excluding holidays and weekly offs. Default P is not counted as saved attendance until the day is saved or initialized. The through-today initialization preserves every saved entry, including half days, and excludes Deepti. Run Admin → School holidays → Prepare attendance through today → Save reviewed update in the connected app to apply missing records.

### r136 — Hindi removed from saved early-class reports

The r130 setup filter did not cover subject snapshots already saved in assessments. Nursery/Playgroup assessment forms, previews, PDF/Excel marksheets, subject exports, totals and completion checks now consistently exclude Hindi from those snapshots. Hindi in Junior/Senior KG is unchanged. Historical Hindi marks remain stored but are not displayed or counted for Nursery/Playgroup. Saving visible marks merges the excluded legacy subjects back unchanged, avoiding lost historical data or shifted EVS field indexes.


### r137 — payment receipts

Administrator-only receipts are available from student payment history and selected collection rows. School fees and other fees always generate separate receipt documents. School payments can be combined or printed individually; other-fee payments are combined into one receipt per student/branch/academic year only when explicitly requested. The request checkbox defaults to off, is disabled if no other-fee payment is selected, and resets on every preview. No zero-payment other-fees receipt is created. An explicit receipt action on one saved other-fee payment counts as that request. Each document includes the unchanged logo/bonafide addresses, student/father, branch/class/year, automatically generated stable receipt number, payment details and electronic-receipt statement. Individual documents can be downloaded separately or in a multi-page PDF.

The summaries use the requested labels Total school fees payable and Other fees received. School receipts show only net school fees, recorded school collections and the school-fee balance; no other-fee names, amounts or notes appear. Other-fees receipts contain no school-fee figures, discount, balance or notes; their totals and balance concern only the collected other-fee heads shown. Other fees received is actual non-school collection income, never prior school collections. The payment table and fee-head breakdown stay specific to the school or other-fees receipt. Unknown other-fee masters remain explicit in that breakdown. Receipt generation creates no payment or balance changes; stale previews and role changes block downloads.

Sample PDFs in preview/ use fictional details and are marked SAMPLE. The school-fees and other-fees previews are separate files; combined/individual bundles demonstrate both school grouping options. They are rendered from the app's PDF drawing commands with the original logo. The approved receipt layout is available under Fees & payments via Preview / download receipts; the preview provides Download PDF. No OneDrive records have changed.

Validation covers category separation, a single other-fees receipt per student in both modes, stable unique numbers, accurate school and other totals, missing fee setup, credit handling, selection integration, preview permissions/staleness, A4 pagination and document text. The older performance.cjs Term I/Term II fixture assertion also fails on the unchanged baseline and is unrelated to receipt work. Browser screenshot checks are unavailable because Chromium cannot launch in this environment.

The review set includes combined school fees, two individual school-fee receipts, Picnic-only, Annual-day-only, and both other fees on one receipt. In each single-head scenario the unpaid other head is not shown. Regression checks verify no other-fees document by default, no unpaid fee-head rows, and one requested document containing only saved collected heads.


### r154 — school-fee installment references

Admin → Year, fees & storage contains grade-wise 3-installment and Apr–Mar monthly reference amounts for each academic year, shared across branches. Zero is allowed, including 2026–27. Existing and new admissions default to 3 installments without rewriting existing records on load. Admissions can choose another scheme, or enable “Modify installment amounts for this student” to save student-specific reference amounts. Disable that checkbox to return to the applicable grade/year master. New-year enrollment clears student-specific amounts and defaults to 3 installments.

References never change annual fees, discounts, actual dues or permitted collection amounts. Allocation uses all saved school-fee payments, in order; Annual Day and Picnic collections are excluded. Fully collected net school fees mark the schedule paid even if its reference total differs. A zero reference amount is unconfigured, rather than a new fee obligation. Saved payment edits and deletions recalculate allocation. Admissions, fee/collection screens and school-fee receipt notes show the scheme and amounts. Collection workbooks include per-student scheme, source, amounts, lifetime allocation and partial-payment status; selected-month receipts remain separate from lifetime installment status.


### r160 — compact, filterable Excel summaries

Excel reports now begin with a compact Summary driven by Branch, Academic year, Month, Grade and Status dropdowns. Month options in the summary follow the selected academic year. The implementation uses ordinary SUMIFS/AVERAGEIFS formulas, saved results and data-validation lists rather than native PivotTable caches. Hidden Report data contains only the data already selected for the report and supports recalculation; visible detail sheets remain available for traceability. Student names are full first/middle/surname values in one field.

Collections have separate amount-by-fee-type and branch/grade/school-fee-status tables. Collection amounts follow the selected months; student status, dues and installment allocation use all saved school-fee payments. School, Annual Day and Picnic amounts remain separate. Income/expense summaries use underlying dated records and include net income/loss. Existing expense downloads retain their working two-sheet layout. Individual marksheets and receipt PDFs keep their document layouts.


### r162 — responsive popups and compact finance actions

Popups contain wide content within the screen width. A sticky horizontal scrollbar with left/right controls appears when popup content needs horizontal scrolling; wide tables remain reachable without scrolling to their last row. Income, Expenses and financial report buttons use the compact student-fee action sizing. Finance history action buttons stack within a bounded column. Browser checks cover every static popup at 360, 768 and 1440 pixel widths, scrollbar movement and finance action sizing.
