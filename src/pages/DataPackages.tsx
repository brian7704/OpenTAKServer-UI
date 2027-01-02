import {
    Button,
    Center,
    Checkbox,
    FileButton,
    Group,
    Modal,
    Pagination,
    Table,
    Switch,
    TableData,
    TextInput,
    useComputedColorScheme,
    Paper,
} from '@mantine/core';
import { notifications } from '@mantine/notifications';
import React, { useEffect, useState } from 'react';
import { IconDownload, IconCircleMinus, IconX, IconCheck, IconQrcode } from '@tabler/icons-react';
import { QRCode } from 'react-qrcode-logo';
import axios from '@/axios_config';
import { apiRoutes } from '@/apiRoutes';
import bytes_formatter from '@/bytes_formatter';
import Logo from "@/images/ots-logo.png";
import {t} from "i18next";
import { DataTable, type DataTableSortStatus } from 'mantine-datatable';

interface DataPackage {
    filename: string;
    creator_uid: string;
    expiration: string;
    hash: string;
    keywords: string;
    mime_type: string;
    size: number;
    formatted_size: string;
    submission_time: string;
    submission_user: string;
    tool: string;
    install_on_enrollment: boolean;
    install_on_connection: boolean;
    callsign: string;
    eud: {
        callsign: string;
    }
    download_button: React.ReactNode;
    delete_button: React.ReactNode;
    qr_button: React.ReactNode;
    install_on_enrollment_switch: React.ReactNode;
    install_on_connection_switch: React.ReactNode;
}

export default function DataPackages() {
    const [dataPackages, setDataPackages] = useState<DataPackage[]>([]);
    const [dataPackageCount, setDataPackageCount] = useState<number>(0);
    const [loading, setLoading] = useState(false);
    const [activePage, setPage] = useState(1);
    const [totalPages, setTotalPages] = useState(1);
    const [file, setFile] = useState<File | null>(null);
    const computedColorScheme = useComputedColorScheme('light', { getInitialValueInEffect: true });
    const [deleteDataPackageOpen, setDeleteDataPackageOpen] = useState(false);
    const [dataPackageToDelete, setDataPackageToDelete] = useState('');
    const [generatingDataPackage, setGeneratingDataPackage] = useState(false);
    const [showGenerateModal, setShowGenerateModal] = useState(false);
    const [serverAddress, setServerAddress] = useState(window.location.hostname);
    const [martiHttpsPort, setMartiHttpsPort] = useState(8443);
    const [customServerAddress, setCustomServerAddress] = useState(window.location.hostname);
    const [saveAsDefault, setSaveAsDefault] = useState(false);
    const [showQrCode, setShowQrCode] = useState(false);
    const [qrHash, setQrHash] = useState('')
    const [qrTitle, setQrTitle] = useState('');
    const [pageSize, setPageSize] = useState(10);
    const [sortStatus, setSortStatus] = useState<DataTableSortStatus<DataPackage>>({
        columnAccessor: 'filename',
        direction: 'asc',
    });

    const effectiveHost = serverAddress || window.location.hostname;
    const qrLink = qrHash
        ? `tak://com.atakmap.app/import?url=${encodeURIComponent(
              `${window.location.protocol}//${effectiveHost}:${martiHttpsPort}/Marti/api/sync/metadata/${qrHash}/tool`
          )}`
        : '';

    useEffect(() => {
        axios.get(apiRoutes.serverAddress).then(r => {
            if (r.status === 200) {
                const resolvedAddress = r.data.server_address || window.location.hostname;
                setServerAddress(resolvedAddress);
                setCustomServerAddress(resolvedAddress);
                if (r.data.marti_https_port) {
                    setMartiHttpsPort(r.data.marti_https_port);
                }
            }
        }).catch(() => {
            // Fall back to window.location.hostname on older servers without /api/server_address
        });
    }, []);

    useEffect(() => {
        if (file) {
            const formData = new FormData();
            formData.append('file', file);
            axios.post(apiRoutes.data_packages, formData, { headers: { 'Content-Type': 'multipart/form-data' } }).then(r => {
                if (r.status === 200) {
                    getDatapackages();
                    notifications.show({
                        title: t('Success'),
                        message: t('Data package successfully uploaded'),
                        icon: <IconCheck />,
                        color: 'green',
                    });
                } else {
                    notifications.show({
                        title: t('Failed to upload data package'),
                        message: r.data.error,
                        icon: <IconX />,
                        color: 'red',
                    });
                }
            }).catch(err => {
                notifications.show({
                    title: t('Failed to upload data package'),
                    message: err.response.data.error,
                    icon: <IconX />,
                    color: 'red',
                });
            });
        }
    }, [file]);

    useEffect(() => {
        setPage(1);
        getDatapackages();
    }, [pageSize]);

    useEffect(() => {
        getDatapackages();
    }, [activePage, sortStatus]);

    function deleteDataPackage() {
        axios.delete(apiRoutes.deleteDataPackage,
            { params: {
                    hash: dataPackageToDelete,
                } }).then(r => {
                    if (r.status === 200) {
                        getDatapackages();
                        notifications.show({
                            title: t('Success'),
                            message: t('Successfully deleted data package'),
                            icon: <IconCheck />,
                            color: 'green',
                        });
                    } else {
                        notifications.show({
                            title: t('Delete Failed'),
                            message: r.data.error,
                            icon: <IconX />,
                            autoClose: false,
                            color: 'red',
                        });
                    }
        }).catch(err => {
            console.log(err);
            notifications.show({
                title: t('Delete Failed'),
                message: err.response.data.error,
                icon: <IconX />,
                autoClose: false,
                color: 'red',
            });
        });
    }

    function updateDataPackage(hash: string, install_on_enrollment: boolean | null = null, install_on_connection: boolean | null = null) {
        axios.patch(apiRoutes.data_packages,
            { hash, install_on_enrollment, install_on_connection })
            .then(r => {
                if (r.status === 200) {
                    getDatapackages();
                }
            }).catch(err => {
                notifications.show({
                    icon: <IconX />,
                    title: t('Failed to update data package'),
                    message: err.response.data.error,
                    color: 'red',
                });
        });
    }

    function getDatapackages() {
        setLoading(true);
        axios.get(apiRoutes.data_packages,{ params: {page: activePage, per_page: pageSize, sort_by: sortStatus.columnAccessor, sort_direction: sortStatus.direction} }
        ).then(r => {
            if (r.status === 200) {
                setLoading(false);
                setDataPackageCount(r.data.total);
                let rows: DataPackage[] = [];

                r.data.results.map((row: DataPackage) => {
                    const link = `${apiRoutes.download_data_packages}?hash=${row.hash}`;
                    row.download_button = <Button component="a" href={link} key={row.hash}><IconDownload size={14} /></Button>;
                    row.qr_button = <Button
                      onClick={() => {
                        setQrHash(row.hash);
                        setQrTitle(row.filename);
                        setShowQrCode(true);
                    }}
                    ><IconQrcode size={14} /> </Button>;

                    row.delete_button = <Button
                      onClick={() => {
                        setDataPackageToDelete(row.hash);
                        setDeleteDataPackageOpen(true);
                    }}
                      key={`${row.hash}_delete`}
                      color='red'
                    ><IconCircleMinus size={14} /></Button>;

                    row.install_on_enrollment_switch = <Switch
                      disabled={localStorage.getItem('administrator') !== 'true' || row.filename.endsWith('_CONFIG.zip')}
                      checked={row.install_on_enrollment}
                      onChange={(e) => {
                        updateDataPackage(row.hash, e.target.checked, row.install_on_connection);
                    }}
                    />;

                    row.install_on_connection_switch = <Switch
                      disabled={localStorage.getItem('administrator') !== 'true' || row.filename.endsWith('_CONFIG.zip')}
                      checked={row.install_on_connection}
                      onChange={(e) => {
                            updateDataPackage(row.hash, row.install_on_enrollment, e.target.checked);
                        }}
                    />;
                    row.callsign = row.eud ? row.eud.callsign : '';
                    row.formatted_size = bytes_formatter(row.size)
                    rows.push(row);
                });

                setPage(r.data.current_page);
                setTotalPages(r.data.total_pages);
                setDataPackages(rows);
            }
        });
    }

    async function generateDataPackage() {
        setGeneratingDataPackage(true);
        const trimmedAddress = customServerAddress.trim();

        try {
            if (saveAsDefault && localStorage.getItem('administrator') === 'true') {
                try {
                    const res = await axios.put(apiRoutes.serverAddress, {
                        server_address: trimmedAddress || null,
                    });
                    if (res.status === 200) {
                        setServerAddress(res.data.server_address || window.location.hostname);
                    }
                } catch (err: any) {
                    notifications.show({
                        title: t('Failed to update server address'),
                        message: err.response?.data?.error || err.message,
                        icon: <IconX />,
                        color: 'red',
                    });
                    return;
                }
            }

            const payload: { username: string | null; server_address?: string } = {
                username: localStorage.getItem('username'),
            };
            if (trimmedAddress) {
                payload.server_address = trimmedAddress;
            }

            const r = await axios.post(apiRoutes.generate_certificate, payload);
            if (r.status === 200) {
                notifications.show({
                    message: t('Successfully created data package'),
                    icon: <IconCheck />,
                    color: 'green',
                });
                setShowGenerateModal(false);
                getDatapackages();
            }
        } catch (err: any) {
            console.log(err);
            notifications.show({
                title: t('Error'),
                message: err.response?.data?.error || err.message,
                icon: <IconX />,
                color: 'red',
            });
        } finally {
            setGeneratingDataPackage(false);
        }
    }

    return (
        <>
            <FileButton onChange={setFile}>
                {(props) => <Button mr="md" {...props}>{t("Upload Data Package")}</Button>}
            </FileButton>
            <Button
              onClick={() => {
                  setCustomServerAddress(serverAddress);
                  setSaveAsDefault(false);
                  setShowGenerateModal(true);
              }}
              loading={generatingDataPackage}
            >
                {t("Generate Configuration Data Package")}
            </Button>
            <Modal
              opened={showGenerateModal}
              onClose={() => {
                  if (!generatingDataPackage) {
                      setShowGenerateModal(false);
                  }
              }}
              title={t("Generate Configuration Data Package")}
            >
                <TextInput
                  label={t("Server Address")}
                  description={t("Hostname or IP address that TAK clients will connect to. Leave blank to use the server default.")}
                  placeholder={window.location.hostname}
                  value={customServerAddress}
                  onChange={(e) => setCustomServerAddress(e.currentTarget.value)}
                />
                {localStorage.getItem('administrator') === 'true' && (
                    <Checkbox
                      mt="md"
                      label={t("Save as default server address")}
                      checked={saveAsDefault}
                      onChange={(e) => setSaveAsDefault(e.currentTarget.checked)}
                    />
                )}
                <Group justify="flex-end" mt="md">
                    <Button
                      variant="default"
                      onClick={() => setShowGenerateModal(false)}
                      disabled={generatingDataPackage}
                    >
                        {t("Cancel")}
                    </Button>
                    <Button onClick={() => generateDataPackage()} loading={generatingDataPackage}>
                        {t("Generate")}
                    </Button>
                </Group>
            </Modal>
            <Modal opened={deleteDataPackageOpen} onClose={() => setDeleteDataPackageOpen(false)} title={t("Are you sure you want to delete this data package?")}>
                <Center>
                    <Button
                      mr="md"
                      onClick={() => {
                            deleteDataPackage();
                            setDeleteDataPackageOpen(false);
                        }}
                    >{t("Yes")}
                    </Button>
                    <Button onClick={() => setDeleteDataPackageOpen(false)}>{t("No")}</Button>
                </Center>
            </Modal>
            <Modal title={qrTitle} opened={showQrCode} onClose={() => setShowQrCode(false)} p="md" pb="lg">
                <Center>
                    <Paper p="md" shadow="xl" withBorder bg="white">
                        <QRCode value={qrLink} size={350} quietZone={10} logoImage={Logo} eyeRadius={50} ecLevel="L" qrStyle="dots" logoWidth={100} logoHeight={100} />
                    </Paper>
                </Center>
            </Modal>
            <Table.ScrollContainer minWidth="100%" mt="md">
                <DataTable
                    withTableBorder
                    borderRadius="md"
                    shadow="sm"
                    striped
                    highlightOnHover
                    records={dataPackages}
                    columns={[{accessor: "filename", title: t("File Name"), sortable: true}, {accessor: "formatted_size", title: t("Size"), sortable: true},
                        {accessor: "submission_user", title: t("Uploader Username"), sortable: true}, {accessor: "callsign", title: t("Uploader Callsign")},
                        {accessor: "submission_time", title: t("Upload Time"), sortable: true}, {accessor: "install_on_enrollment_switch", title: t("Install on Enrollment")},
                        {accessor: "install_on_connection_switch", title: t("Install on Connection")}, {accessor: "download_button", title: t("Download")},
                        {accessor: "delete_button", title: t("Delete")}, {accessor: "qr_button", title: t("QR Code")}]}
                    page={activePage}
                    onPageChange={(p) => setPage(p)}
                    onRecordsPerPageChange={setPageSize}
                    totalRecords={dataPackageCount}
                    recordsPerPage={pageSize}
                    recordsPerPageOptions={[10, 15, 20, 25, 30, 35, 40, 45, 50]}
                    sortStatus={sortStatus}
                    onSortStatusChange={setSortStatus}
                    fetching={loading}
                    minHeight={180}
                />
            </Table.ScrollContainer>
        </>
    );
}
