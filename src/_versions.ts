export interface TsAppVersion {
    version: string;
    name: string;
    description?: string;
    versionLong?: string;
    versionDate: string;
    gitCommitHash?: string;
    gitCommitDate?: string;
    gitTag?: string;
};
export const versions: TsAppVersion = {
    version: '0.0.0',
    name: 'opentakserver-ui',
    versionDate: '2026-11-11T16:32:55.626Z',
    gitCommitHash: 'g5e670fa',
    gitCommitDate: '2026-11-11T02:04:10.000Z',
    versionLong: '0.0.0-g5e670fa',
    gitTag: 'v1.8.1',
};
export default versions;
