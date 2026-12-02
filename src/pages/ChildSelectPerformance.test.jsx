import { act, fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import ChildSelectPage from './ChildSelectPage';
import { getMyPatients } from '../lib/database';
import { getVerifiedPatient, isVerificationCurrent } from '../lib/accessVerification';
jest.mock('../lib/database',()=>({getMyPatients:jest.fn(),createMyPatient:jest.fn(),deleteMyPatient:jest.fn(),isSupabaseConfigured:()=>true}));
jest.mock('../lib/accessVerification',()=>({currentVerificationTicket:()=>({ownerId:'owner-a',generation:1}),isVerificationCurrent:jest.fn(),getVerifiedUser:async()=>({id:'owner-a'}),getVerifiedPatient:jest.fn(),invalidateVerifiedPatients:jest.fn()}));
jest.mock('../utils/resultSync',()=>({areResultMirrorsReady:()=>true}));
const cloud={id:'child-a',childId:'child-a',guardian_id:'owner-a',nickname:'快取角色',birth_date:'2021-01-01'};
const local={childId:'local-a',nickname:'待同步角色',birthday:'2021-01-01',syncStatus:'local-only'};
function open(){return render(<MemoryRouter initialEntries={['/child-select']}><Routes><Route path='/child-select' element={<ChildSelectPage/>}/><Route path='/mode-select' element={<p>mode ready</p>}/></Routes></MemoryRouter>);}
beforeEach(()=>{jest.clearAllMocks();localStorage.clear();sessionStorage.clear();isVerificationCurrent.mockReturnValue(true);getMyPatients.mockReturnValue(new Promise(()=>{}));getVerifiedPatient.mockResolvedValue({id:'child-a',guardian_id:'owner-a'});localStorage.setItem('childrenProfiles',JSON.stringify([cloud,local]));});
test('owned display cache appears while sync is pending and conflict actions stay disabled',async()=>{open();expect(screen.getByRole('button',{name:'選擇 快取角色'})).toBeEnabled();expect(screen.getAllByRole('button',{name:'移除角色'})[0]).toBeDisabled();expect(getMyPatients).toHaveBeenCalledTimes(1);});
test('selecting cached data still verifies the patient before navigating',async()=>{open();fireEvent.click(screen.getByRole('button',{name:'選擇 快取角色'}));expect(await screen.findByText('mode ready')).toBeInTheDocument();expect(getVerifiedPatient).toHaveBeenCalledWith({id:'owner-a'},'child-a');});
test('foreign or revoked cached patient never navigates',async()=>{getVerifiedPatient.mockResolvedValue(null);open();fireEvent.click(screen.getByRole('button',{name:'選擇 快取角色'}));expect(await screen.findByRole('alert')).toHaveTextContent('存取權限');expect(screen.queryByText('mode ready')).toBeNull();});
test('cloud refresh retains unsynced local children',async()=>{getMyPatients.mockResolvedValue([cloud]);open();expect(await screen.findByRole('button',{name:'選擇 待同步角色'})).toBeInTheDocument();await act(async()=>{});expect(JSON.parse(localStorage.getItem('childrenProfiles')).find(c=>c.childId==='local-a')).toMatchObject({syncStatus:'local-only'});expect(JSON.parse(localStorage.getItem('efChildrenProfiles:owner-a')).find(c=>c.childId==='local-a')).toMatchObject({syncStatus:'local-only'});});
test('failed synchronization keeps local data and exposes a working retry',async()=>{getMyPatients.mockRejectedValueOnce(new Error('offline')).mockResolvedValueOnce([cloud]);open();expect(await screen.findByRole('alert')).toHaveTextContent('已保留本機資料');fireEvent.click(screen.getByRole('button',{name:'重新同步'}));await act(async()=>{});expect(getMyPatients).toHaveBeenCalledTimes(2);expect(screen.getByText('待同步角色')).toBeInTheDocument();});
test('a late response after owner replacement cannot overwrite browser data',async()=>{let resolve;getMyPatients.mockReturnValue(new Promise(r=>{resolve=r;}));open();const prior=localStorage.getItem('childrenProfiles');isVerificationCurrent.mockReturnValue(false);await act(async()=>resolve([{id:'foreign-child',nickname:'外部角色'}]));expect(localStorage.getItem('childrenProfiles')).toBe(prior);expect(screen.queryByText('外部角色')).toBeNull();});

test('owner-scoped display cache takes precedence over another account legacy rows',()=>{
  localStorage.setItem('efChildrenProfiles:owner-a',JSON.stringify([cloud]));
  localStorage.setItem('efChildrenProfiles:owner-b',JSON.stringify([{id:'foreign',guardian_id:'owner-b',nickname:'其他帳號角色'}]));
  localStorage.setItem('childrenProfiles',JSON.stringify([{id:'foreign',guardian_id:'owner-b',nickname:'其他帳號角色'}]));
  open();expect(screen.getByRole('button',{name:'選擇 快取角色'})).toBeInTheDocument();expect(screen.queryByText('其他帳號角色')).toBeNull();
});
test('an empty owned cache does not resurrect stale legacy children',()=>{
  localStorage.setItem('efChildrenProfiles:owner-a','[]');open();expect(screen.queryByRole('button',{name:'選擇 快取角色'})).toBeNull();
});
