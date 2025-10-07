import { Component } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { CommonModule } from '@angular/common';
import { HttpClientModule } from '@angular/common/http';
import { EventosComponent } from './components/eventos.component';
import { MeusIngressosComponent } from './components/meus-ingressos.component';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [RouterOutlet, CommonModule, HttpClientModule, EventosComponent, MeusIngressosComponent],
  templateUrl: './app.component.html',
  styleUrl: './app.component.css'
})
export class AppComponent {
  title = 'Sistema de Ingressos';
  activeTab: 'eventos' | 'ingressos' = 'eventos';

  setActiveTab(tab: 'eventos' | 'ingressos') {
    this.activeTab = tab;
  }
}
