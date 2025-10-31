import Icon from '@ant-design/icons/lib/components/Icon';
import React from 'react';
import SubdomainsIcon from '../../images/subdomain.svg?react';

type Props = {
    style?: React.CSSProperties;
};

export default function SubdomainIcon({ style }: Props) {
    return <Icon component={SubdomainsIcon} style={style} />;
}
