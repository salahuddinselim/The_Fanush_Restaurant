import { TestBed } from '@angular/core/testing';
import { of, throwError } from 'rxjs';
import { AuthService } from '../../core/services/auth.service';
import { ChangePasswordComponent } from './change-password.component';

describe('ChangePasswordComponent', () => {
  let auth: jasmine.SpyObj<AuthService>;
  let component: ChangePasswordComponent;

  beforeEach(() => {
    auth = jasmine.createSpyObj<AuthService>('AuthService', ['changePassword']);
    TestBed.configureTestingModule({ imports: [ChangePasswordComponent], providers: [{ provide: AuthService, useValue: auth }] });
    component = TestBed.createComponent(ChangePasswordComponent).componentInstance;
  });

  const fill = (current: string, next: string, repeat = next) => Object.assign(component, { current, next, repeat });

  it('does not send a weak or mistyped new password', () => {
    for (const weak of ['Sh0rt!', 'new-battery-staple-1', 'NEW-BATTERY-STAPLE-1', 'New-battery-staple', 'NewBatteryStaple1']) {
      fill('old-password', weak);
      component.submit();
      expect(component.error).withContext(weak).toContain('every rule');
    }
    fill('old-password', 'New-battery-staple-1', 'New-battery-stapel-1');
    component.submit();
    expect(component.error).toContain('do not match');
    expect(auth.changePassword).not.toHaveBeenCalled();
  });

  it('changes the password and clears the fields', () => {
    auth.changePassword.and.returnValue(of({ detail: 'ok' }));
    fill('old-password', 'New-battery-staple-1');
    component.submit();
    expect(auth.changePassword).toHaveBeenCalledWith('old-password', 'New-battery-staple-1');
    expect(component.done).toBeTrue();
    expect(component.next).toBe('');
  });

  it('explains a wrong current password', () => {
    auth.changePassword.and.returnValue(throwError(() => ({ status: 400, error: { detail: 'Your current password is not correct' } })));
    fill('wrong-one', 'New-battery-staple-1');
    component.submit();
    expect(component.error).toContain('current password is not correct');
    expect(component.done).toBeFalse();
  });
});
