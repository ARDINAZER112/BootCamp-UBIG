<?php

namespace App\Http\Controllers

use Illuminate\Request

class society extends controllers() {

public function society() {
		spot::with(['vaccines.vaccinationsid, namakolom', 'vaccinesid, namakolom'])
	}
}
