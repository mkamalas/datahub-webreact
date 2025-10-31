import React, { useState, useMemo } from 'react';
import { Select, Typography, message, Spin } from 'antd';
import { useGetAuthenticatedUser } from '../../useGetAuthenticatedUser';
import SelectArrow from '../../../images/select-arrow.svg';
import '../dataUsageRights/AccessGroupManager.less';
import SettingsIcon from '../../../images/color-gear-icon.png';
import { useGetIdentityUrns } from '../useGetUserIdentity';

interface HcdpIdentitySelectProps {
    value?: any;
    disabled?: boolean;
    onChange?: any;
    showAll?: boolean;
    hidePendingViewer?: boolean;
}
export const HcdpIdentitySelect = ({
    value,
    disabled,
    onChange,
    showAll,
    hidePendingViewer,
}: HcdpIdentitySelectProps): JSX.Element => {
    const user = useGetAuthenticatedUser();
    const userName = user?.corpUser?.username || '';
    const [selectedValue, setSelectedValue] = useState(showAll ? 'All' : undefined);
    const { identity, loading, error } = useGetIdentityUrns();

    const NoResourceGroups = (): JSX.Element => {
        return (
            <div className="informational-text-container">
                <p className="informational-text">
                    <img src={SettingsIcon} alt="Manage Users" style={{ display: 'inline' }} />
                    &nbsp;&nbsp;&nbsp;&nbsp;You are not part of any resource groups. Please contact an administrator.
                </p>
            </div>
        );
    };

    const onSelectChange = (key, obj) => {
        if (!obj) {
            return;
        }
        const selectedIdentity = [{ urn: 'All' }].concat(identity || [])?.filter((rg) => rg?.urn === obj?.value);
        setSelectedValue(obj?.value);
        onChange?.(selectedIdentity, userName);
    };

    const ResourceGroups = (): JSX.Element => {
        const combinedResourceGroups = identity
            ?.filter((item) => !hidePendingViewer || item.isAdmin || item.isViewer || !!item.rgRole)
            ?.map((id) => ({
                value: id?.urn || 'NA',
                label: id?.resourceGroupAlias || 'NA',
            }));

        const allCombinedResourceGroups = showAll
            ? [{ value: 'All', label: 'All' }].concat(combinedResourceGroups || [])
            : combinedResourceGroups;

        return combinedResourceGroups && combinedResourceGroups?.length > 0 ? (
            <div>
                <Select
                    size="large"
                    className="identity-select"
                    options={allCombinedResourceGroups}
                    value={value || selectedValue}
                    suffixIcon={<img src={SelectArrow} alt="Select" />}
                    notFoundContent={loading ? <Spin size="small" /> : null}
                    disabled={disabled}
                    onChange={onSelectChange}
                    placeholder="Select resource group"
                    defaultValue={showAll && allCombinedResourceGroups?.[0].value}
                />
            </div>
        ) : (
            <NoResourceGroups />
        );
    };

    useMemo(() => {
        if (!loading && error) {
            message.error(`Error fetching resource groups: ${error.message}`, 5);
        }
    }, [loading, error]);
    return (
        <>
            {loading && <Typography.Paragraph>loading...</Typography.Paragraph>}
            {!loading && !error && <ResourceGroups />}
        </>
    );
};
