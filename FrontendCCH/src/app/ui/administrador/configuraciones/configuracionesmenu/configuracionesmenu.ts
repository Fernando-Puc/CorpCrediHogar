import { Component } from '@angular/core';
import { MatIcon } from '@angular/material/icon';
import { RouterLink } from '@angular/router';

@Component({
  selector: 'app-configuracionesmenu',
  imports: [MatIcon, RouterLink],
  templateUrl: './configuracionesmenu.html',
  styleUrl: '../../almacen/menualmacen/menualmacen.scss',
})
export class Configuracionesmenu {}
