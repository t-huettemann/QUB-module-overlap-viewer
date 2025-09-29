/**
 * Convert a 2D array into a CSV string
 https://stackoverflow.com/questions/14964035/how-to-export-javascript-array-info-to-csv-on-client-side
 */
function arrayToCsv(data){
  return data.map(row =>
    row
    .map(String)  // convert every value to String
    .map(v => v.replaceAll('"', '""'))  // escape double quotes
    .map(v => `"${v}"`)  // quote it
    .join(',')  // comma-separated
  ).join('\n');  // rows starting on new lines
}

function enrolmentApp() {
    return {
        // Explicitly define availableModules as a reactive array
        availableModules: [],

        // File processing state - use a getter/setter to ensure reactivity
        fileProcessed: false,
	
        // Selected modules
        module1: '',
        module2: '',

	// module data
	modules: {},

	// student data
	students: {},
	
        // Checkbox states
        includeModule1: false,
        includeModule2: false,
	includeOverlap: false,
        
        // Display content for each column
        module1Display: '',
	module1No:      '(no module selected)',
        module2Display: '',
	module2No:      '(no module selected)',
        overlapDisplay: '',
	overlapNo:      ' ',
        
	// copy-2-clipboard data
	module1_c2c: [],
	overlap_c2c: [],
	module2_c2c: [],

	// helper data for visual feedback on buttons
	lastCopiedButtonId: null,

	// File upload handler
        handleFileUpload(event, data) {
            const file = event.target.files[0];
	    if (!file) {return;}
	    
	    // Read the file
	    const reader = new FileReader();
	    reader.onload = (e) => {
		let csv_as_read = e.target.result;
		let CSV_parsed = Papa.parse(csv_as_read);
		let CSV = CSV_parsed.data;

		// grab data - go through all rows of the CSV file
		// and populate the 'modules' dictionary
		CSV.forEach(
		    function(row, rowindex) {
			if (
			    (row[19] !== 'UG')                      // filter UG students
				// ||
				// ((row[9] !== 'GRD') && (row[9] !== 'RES')
				//  && (row[9] !== 'PNP') && (row[9] !== 'EO')) // check grade base
				||
				(row[28] !== "Active in Program") // check status
			) {
			    // console.log("Filtered student " + row[2]);
			    // skip this student
			    return;
			}
			let mc = row[3] + row[4];
			// console.log("Found module: " + mc);
			if (!(mc in data.modules)) {
			    data.modules[mc] = {
				'name':     row[5],
				'CATS':     row[6],
				'students': [],
				'size': 0,
			    };
			}
			let id = row[2];
			data.modules[mc]['students'].push(id);
			// record student enrolment data
			if (!(id in data.students)) {
			    data.students[id] = {
				'modules': [],       // module codes and names
				'mcs':     [],       // module codes
				'last':    row[0],
				'first':   row[1],
				'pathway': [row[25], row[27]].join(' ').trimRight(),
				'email':   row[18],
				'mode':    {},
			    };
			}
			data.students[id]['modules'].push(`${mc} (${Math.trunc(row[6])}) ${row[5]}`);
			data.students[id]['mcs'].push(mc);
			data.students[id]['mode'][mc] = row[12];  // mode, can be "P" or "EO" (and possibly other values)
		    } 
		);

		// populate the list of available modules
		let mods = [];
		var list_of_modules = Object.keys(data.modules).sort();
		// console.log(list_of_modules);
		for (var key of list_of_modules) {
		    // console.log(key);
		    mods.push([key + ' ' + data.modules[key]['name'], key]);
		    data.modules[key]['size'] = data.modules[key]['students'].length;
		    data.modules[key]['students'].sort(
			(a,b) => {
			    return 0
				|| data.students[a]['last'].localeCompare(data.students[b]['last'])
				|| data.students[a]['first'].localeCompare(data.students[b]['first'])
				|| a-b;
			}
		    );
		    
		}
		// mods.sort();
		this.availableModules = mods;

		// sort list of modules of individual students

		for (const id in this.students) {
		    this.students[id]['modules'].sort();
		}
		
		// make file as processes
		this.fileProcessed = true;
	    };
	    
	    reader.onerror = () => {
		showMessage("Error reading the file. Please try again.", "error");
	    };
	    reader.readAsText(file, 'ISO-8859-1');

        },
        
        // Update display based on selections
        updateDisplay() {
            
            if (this.module1) {
		// display list of students for module1
		this.module1No = this.modules[this.module1]['size'] + " student" + (this.modules[this.module1]['size'] == 1 ? "" : "s");
		let t = [];
		this.module1_c2c = [];
		const ss = this.modules[this.module1]['students'];
		for (const s of ss) {
		    t.push(`${(this.students[s]['mode'][this.module1] == 'EO' ? 'x' : ' ')}${s} ${(this.students[s]['last'] + ', ' + this.students[s]['first']+',').padEnd(25)} ${(this.students[s]['pathway'] + ',').padEnd(44)} ${this.students[s]['email']}`);

		    // create export data
		    let r = [
			s,
			this.students[s]['last'],
			this.students[s]['first'],
			this.students[s]['email'],
			this.students[s]['pathway'],
		    ];
		    for (const m of this.students[s]['mcs']) {
			r.push(m);
			r.push(this.modules[m]['CATS']);
			r.push(this.modules[m]['name']);
		    }
		    this.module1_c2c.push(r);

		    if (this.includeModule1) {
			for (const enr of this.students[s]['modules']) {
			    t.push('    ' + enr);
			}
		    }
		}
                this.module1Display = `${t.join("\n")}`;
            } else {
		this.module1No = '(no module selected)';
		this.module1Display = '';
		this.module1_c2c = [];
	    }
            
            if (this.module2) {
		// display list of students for module2
		this.module2No = this.modules[this.module2]['size'] + " student" + (this.modules[this.module2]['size'] == 1 ? "" : "s");
		let t = [];
		this.module2_c2c = [];
		const ss = this.modules[this.module2]['students'];
		for (const s of ss) {
		    t.push(`${(this.students[s]['mode'][this.module2] == 'EO' ? 'x' : ' ')}${s} ${(this.students[s]['last'] + ', ' + this.students[s]['first']+',').padEnd(25)} ${(this.students[s]['pathway'] + ',').padEnd(44)} ${this.students[s]['email']}`);

		    // create export data
		    let r = [
			s,
			this.students[s]['last'],
			this.students[s]['first'],
			this.students[s]['email'],
			this.students[s]['pathway'],
		    ];
		    for (const m of this.students[s]['mcs']) {
			r.push(m);
			r.push(this.modules[m]['CATS']);
			r.push(this.modules[m]['name']);
		    }
		    this.module2_c2c.push(r);

		    if (this.includeModule2) {
			for (const enr of this.students[s]['modules']) {
			    t.push('    ' + enr);
			}
		    }
		}
                this.module2Display = `${t.join("\n")}`;
            } else {
		this.module2No = '(no module selected)';
		this.module2Display = '';
		this.module2_c2c = [];
	    }

	    if (this.module1 && this.module2) {
		let s1 = new Set(this.modules[this.module1]['students']);
		let s2 = new Set(this.modules[this.module2]['students']);
		let ol = s1.intersection(s2);

		if (ol.size > 0) {
		    this.overlapNo = ol.size + " student" + (ol.size == 1 ? "" : "s");
		    let t = [];
		    this.overlap_c2c = [];
		    for (const s of ol) {
			let r = [
			    s,
			    this.students[s]['last'],
			    this.students[s]['first'],
			    this.students[s]['email'],
			    this.students[s]['pathway'],
			];
			for (const m of this.students[s]['mcs']) {
			    console.log(m);
			    r.push(m);
			    r.push(this.modules[m]['CATS']);
			    r.push(this.modules[m]['name']);
			}
			this.overlap_c2c.push(r);
			t.push(`${s} ${(this.students[s]['last'] + ', ' + this.students[s]['first']+',').padEnd(25)} ${(this.students[s]['pathway'] + ',').padEnd(44)} ${this.students[s]['email']}`);
			if (this.includeOverlap) {
			    for (const enr of this.students[s]['modules']) {
				t.push('    ' + enr);
			    }
			}
		    }
                    this.overlapDisplay = `${t.join("\n")}`;
		} else {
		    this.overlapNo = '(no overlap)';
		    this.overlapDisplay = '';
		    this.overlap_c2c = [];
		}

	    } else {
		this.overlapNo = ' ';
		this.overlapDisplay = '';
		this.overlap_c2c = [];
	    }
	},

	moduledata2clipboard(m, buttonId) {
	    this.copyToClipboard (arrayToCsv(m), buttonId);
	},

	highlightButton(buttonId) {
	    // Remove previous highlight if exists
	    if (this.lastCopiedButtonId) {
		const prevButton = document.getElementById(this.lastCopiedButtonId);
		if (prevButton) {
		    prevButton.classList.remove('activated');
		}
	    }
	    
	    // Highlight current button
	    const button = document.getElementById(buttonId);
	    if (button) {
		button.classList.add('activated');
		this.lastCopiedButtonId = buttonId;
		
		// Remove highlight after 500ms
		setTimeout(() => {
		    button.classList.remove('activated');
		    this.lastCopiedButtonId = null;
		}, 500);
	    }
	},

	// copy string to clipboard
	copyToClipboard(text, buttonId) {
            navigator.clipboard.writeText(text).then(() => {
		// Highlight the button (visual feedback)
		this.highlightButton(buttonId);
            }).catch(err => {
		console.error('Failed to copy: ', err);
            });
	},

    };
}
