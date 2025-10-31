import React, { useEffect, useState } from 'react';
import { useHistory, useLocation } from 'react-router';
import { Drawer, Menu } from 'antd';
import { AuditOutlined, BarChartOutlined, CloseOutlined, CodeOutlined, DatabaseOutlined, FileOutlined, HomeOutlined,  SearchOutlined, SettingOutlined, TeamOutlined, UploadOutlined } from '@ant-design/icons';
import DataAssetsIcon from '../../../images/dataAsset.svg';
import DataProductsIcon from '../../../images/dataProduct.svg';
import HCPIcon from '../../../images/HCPIcon.svg';
import LinkOutIcon from '../../../images/link-out.svg';
import AISparkleMenuIcon from '../../../images/AISparkleMenuIcon.svg';

interface LeftNavMenuProps {
    visible: boolean;
    extraProps?: any;
    onClose: (state?) => void
}

export const LeftNavMenu: React.FC<LeftNavMenuProps> = ({ visible, extraProps, onClose }) => {
    const [openKeys, setOpenKeys] = React.useState<string[]>([]);
    const [selectedKeys, setSelectedKeys] = React.useState<string[]>([]);
    const history = useHistory();

    const handleMenuOpenChange = (keys) => {
        setOpenKeys(keys);
    };

    const closeLeftNavMenu = (resetMenu?) => {
        if (resetMenu) {
            setSelectedKeys([]);
            setOpenKeys([]);
        }
        onClose?.();
    };
    
    const handleMenuClick = (path: string, resetMenu?: boolean) => {
        if (resetMenu) {
            closeLeftNavMenu(resetMenu);
        } else {
            onClose?.(false);
        }
        history.push(path);
    };

    const openLink = (url: string, openInNewTab?) => {
        closeLeftNavMenu();
        window.open(url, openInNewTab ? '_blank' : '_self');
    };

    const dataCatalogMenuItems = [
        {
            key: 'close',
            label: 
            <span style={{ fontSize: '22px' }}>
                Data Catalog
            </span>,
            icon: <CloseOutlined style={{ fontSize: '22px' }}/>,
            onClick: () => {
                closeLeftNavMenu();
            },
            style: { fontSize: '24px' },
        },
        {
            key: 'divider',
            type: 'divider',
            style: { paddingBottom: '10px' },
        },
        {
            key: 'home',
            label: 'Home',
            icon: <HomeOutlined />,
            onClick: () => {
                handleMenuClick('/');
            },
            style: { backgroundColor: 'rgba(230, 247, 255, 1)', color: 'rgba(24, 144, 255, 1)' },
        },
        {
            key: 'browse',
            label: 'Browse',
            icon: <SearchOutlined />,
            onClick: () => {
                handleMenuClick('/data-forge/search');
            },
        },
        {
            key: 'mydata',
            label: 'My Data',
            icon: <DatabaseOutlined />,
            children: [
                {
                    key: 'dataAssets',
                    label: 'Data Assets',
                    icon: <img src={DataAssetsIcon} alt="Data Assets" style={{ width: '16px', height: '16px' }} />,
                    onClick: () => {
                        handleMenuClick('/data-forge/datasets/dataAssets');
                    },
                },
                {
                    key: 'dataProducts',
                    label: 'Data Products',
                    icon: <img src={DataProductsIcon} alt="Data Products" style={{ width: '16px', height: '16px' }} />,
                    onClick: () => {
                        handleMenuClick('/data-forge/datasets/myProduct');
                    },
                },
                {
                    key: 'datasets',
                    label: 'Datasets',
                    icon: <DatabaseOutlined />,
                    onClick: () => {
                        handleMenuClick('/data-forge/datasets/myDataset');
                    },
                },
                {
                    key: 'subscriptions',
                    label: 'Subscriptions',
                    icon: <FileOutlined />,
                    onClick: () => {
                        handleMenuClick('/data-forge/datasets/mySubscriptions');
                    },
                },
                {
                    key: 'accessGroups',
                    label: 'Access Groups',
                    icon: <TeamOutlined />,
                    onClick: () => {
                        handleMenuClick('/data-forge/datasets/myAccessGroups');
                    },
                },
                {
                    key: 'uploadedFiles',
                    label: 'Uploaded Files',
                    icon: <UploadOutlined />,
                    onClick: () => {
                        handleMenuClick('/data-forge/datasets/myuploadedfiles');
                    },
                },
            ],
        },
        ...(extraProps?.showDataProductsApprovals
            ? [
                {
                    key: 'actions',
                    label: 'Actions',
                    icon: <AuditOutlined />,
                    children: [
                        {
                            key: 'dataAssetApprovals',
                            label: 'Data Asset Approvals',
                            icon: <AuditOutlined />,
                            onClick: () => {
                                handleMenuClick('/data-forge/approvalSummary/myApprovedDataAssets');
                            },
                        },
                        {
                            key: 'dataProductApprovals',
                            label: 'Data Product Approvals',
                            icon: <AuditOutlined />,
                            onClick: () => {
                                handleMenuClick('/data-forge/approvalSummary/myApprovedProduct');
                            },
                        },
                        {
                            key: 'subscriptionApprovals',
                            label: 'Subscription Approvals',
                            icon: <AuditOutlined />,
                            onClick: () => {
                                handleMenuClick('/data-forge/approvalSummary/myApprovedSubscriptions');
                            },
                        },
                    ],
                },
            ]
            : []),
        ...(extraProps?.showMLEnrichments
        ? [
            {
                key: 'mlEnrichment',
                label: 'ML Enrichment',
                icon: <img src={AISparkleMenuIcon} alt="AISparkle" />,
                children: [
                    {
                        key: 'predictions',
                        label: 'Predictions',
                        icon: <FileOutlined />,
                        onClick: () => {
                            handleMenuClick('/data-forge/mlenrichments/predictions');
                        },
                    },
                    {
                        key: 'models',
                        label: 'Models',
                        icon: <CodeOutlined />,
                        onClick: () => {
                            handleMenuClick('/data-forge/mlenrichments/models');
                        },
                    },
                ],
            },
        ]
        : []),
        ...(extraProps?.showAnalytics
            ? [
                {
                    key: 'analytics',
                    label: 'Analytics',
                    icon: <BarChartOutlined />,
                    onClick: () => {
                        handleMenuClick('/analytics');
                    },
                },
            ]
            : []),
        ...(extraProps?.showSettings
            ? [
                {
                    key: 'admin',
                    label: 'Admin',
                    icon: <SettingOutlined />,
                    onClick: () => {
                        handleMenuClick('/settings');
                    },
                },
            ]
            : []),
        ...(!extraProps?.showSettings
            ? [
                {
                    key: 'settings',
                    label: 'Settings',
                    icon: <SettingOutlined />,
                    onClick: () => {
                        handleMenuClick('/settings');
                    },
                },
            ]
            : []),
        {
            key: 'divider',
            type: 'divider',
        },
        {
            key: 'console',
            label: (
                <span style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'space-between', width: '100%' }}>
                    Console
                    <img 
                        src={LinkOutIcon} 
                        alt="HCPIcon" 
                        style={{ verticalAlign: 'middle', display: 'inline-block' }} 
                    />
                </span>
            ),
            icon: <span style={{ width: '15px', display: 'inline-block' }} />,
            onClick: () => {
                openLink('https://console.hcp.uhg.com/', true);
            },
        },
        {
            key: 'hcp',
            label: (
                <span style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'space-between', width: '100%' }}>
                    Healthcare Platform
                    <img 
                        src={LinkOutIcon} 
                        alt="HCPIcon" 
                        style={{ verticalAlign: 'middle', display: 'inline-block' }} 
                    />
                </span>
            ),
            icon: <img src={HCPIcon} alt="HCPIcon" />,
            onClick: () => {
                openLink('https://hcp.uhg.com/', true);
            },
        },
    ];

    return (
        <Drawer
            placement="left"
            closable={false}
            onClose={() => closeLeftNavMenu()}
            open={visible}
        >
            <Menu
                mode="inline"
                items={dataCatalogMenuItems}
                openKeys={openKeys}
                selectedKeys={selectedKeys}
                onOpenChange={handleMenuOpenChange}
                style={{
                    border: 'none',
                    height: '100%',
                    overflowX: 'hidden',
                    width: '100%',
                    paddingTop: 0,
                }}
            />
        </Drawer>
    );
};
