import { Routes } from '@angular/router';
import { HomePageComponent } from './pages/home-page.component';
import { JobsPageComponent } from './pages/jobs-page.component';
import { LoginPageComponent } from './pages/login-page.component';
import { RegisterPageComponent } from './pages/register-page.component';
import { CvPageComponent } from './pages/cv-page.component';

export const appRoutes: Routes = [
  { path: '', component: HomePageComponent, title: 'FJob — Việc làm công nghệ tổng hợp' },
  { path: 'viec-lam', component: JobsPageComponent, title: 'Tìm việc — FJob' },
  { path: 'cv', component: CvPageComponent, title: 'CV của bạn — FJob' },
  { path: 'dang-nhap', component: LoginPageComponent, title: 'Đăng nhập — FJob' },
  { path: 'dang-ky', component: RegisterPageComponent, title: 'Tạo tài khoản — FJob' },
  { path: '**', redirectTo: '' }
];
